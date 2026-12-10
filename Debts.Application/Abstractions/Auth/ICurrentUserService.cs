namespace Debts.Application.Abstractions.Auth;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    string? Name { get; }
    IReadOnlyCollection<string> Roles { get; }
    bool IsInRole(string role);

    /// <summary>Admin y DebtAdmin pueden ver y operar deudas de cualquier usuario.</summary>
    bool CanManageAllDebts => IsInRole("Admin") || IsInRole("DebtAdmin");
}