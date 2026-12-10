namespace Debts.Application.DTOs;

public class DebtDto
{
    public Guid Id { get; set; }

    public decimal Amount { get; set; }

    public Guid UserId { get; set; }

    public bool IsSettled { get; set; }
    
    public decimal? NegotiatedAmount { get; set; }

    public DateTime CreatedAt { get; set; }

    public static DebtDto FromEntity(Domain.Entities.Debt debt) => new()
    {
        Id = debt.Id,
        Amount = debt.OriginalAmount,
        UserId = debt.UserId,
        IsSettled = debt.IsSettled,
        NegotiatedAmount = debt.NegotiatedAmount,
        CreatedAt = debt.CreatedAt
    };
}