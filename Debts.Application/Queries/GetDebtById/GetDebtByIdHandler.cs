using System.Text.Json;
using Debts.Application.Abstractions.Persistence;
using Debts.Application.DTOs;
using Debts.Application.Queries.GetDebts;
using Debts.Domain.Exceptions;
using MediatR;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using Debts.Application.Abstractions.Auth;
using Debts.Application.Auth;

namespace Debts.Application.Queries.GetDebtById;

public class GetDebtByIdHandler : IRequestHandler<GetDebtByIdQuery, DebtDto>
{
    private readonly IDebtRepository _repository;
    private readonly IDistributedCache _cache;
    private readonly ILogger<GetDebtByIdHandler> _logger;
    private readonly ICurrentUserService _currentUserService;

    public GetDebtByIdHandler(IDebtRepository repository, IDistributedCache cache, ILogger<GetDebtByIdHandler> logger, ICurrentUserService currentUserService)
    {
        _repository = repository;
        _cache = cache;
        _logger = logger;
        _currentUserService = currentUserService;
    }

    public async Task<DebtDto> Handle(GetDebtByIdQuery query, CancellationToken cancellationToken)
    {
        var cacheKey = $"debt:{query.Id}";
        var cachedDebt = await _cache.GetStringAsync(cacheKey);
        
        if (cachedDebt is not null)
        {
            _logger.LogInformation(
                "Debt {DebtId} retrieved from cache",
                query.Id);

            var cachedDto = JsonSerializer.Deserialize<DebtDto>(cachedDebt)!;
            DebtAccess.EnsureCanAccess(_currentUserService, cachedDto.UserId);
            return cachedDto;
        }
        
        var debt = await _repository.GetByIdAsync(query.Id);

        if (debt is null)
        {
            throw new NotFoundException("Debt not found");
        }
        
        DebtAccess.EnsureCanAccess(_currentUserService, debt.UserId);

        var debtDto = DebtDto.FromEntity(debt);
        
        var serializedDebt = JsonSerializer.Serialize(debtDto);

        await _cache.SetStringAsync(
            cacheKey,
            serializedDebt,
            new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow =
                    TimeSpan.FromMinutes(5)
            });
        
        return debtDto;
    }
    
}