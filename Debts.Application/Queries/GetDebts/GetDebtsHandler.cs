using Debts.Application.Abstractions.Auth;
using Debts.Application.Abstractions.Persistence;
using Debts.Application.DTOs;
using Debts.Domain.Exceptions;
using MediatR;

namespace Debts.Application.Queries.GetDebts;

public class GetDebtsHandler  : IRequestHandler<GetDebtsQuery, List<DebtDto>>
{
    private readonly IDebtRepository _repository;
    private readonly ICurrentUserService _currentUserService;

    public GetDebtsHandler(IDebtRepository repository, ICurrentUserService currentUserService)
    {
        _repository = repository;
        _currentUserService = currentUserService;
    }

    public async Task<List<DebtDto>> Handle(GetDebtsQuery query, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
                     ?? throw new UnauthorizedException("User is not authenticated");

        // Admin y DebtAdmin ven todas las deudas; el resto, solo las propias.
        var debts = _currentUserService.CanManageAllDebts
            ? await _repository.GetAllAsync()
            : await _repository.GetByUserIdAsync(userId);

        return debts.Select(DebtDto.FromEntity).ToList();
    }
}