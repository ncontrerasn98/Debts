using Debts.Application.Abstractions.Auth;
using Debts.Domain.Exceptions;

namespace Debts.Application.Auth;

public static class DebtAccess
{
    /// <summary>
    /// Verifica que el usuario actual sea dueño de la deuda o tenga un rol que gestione todas.
    /// Si no, responde 404 (no 403) para no revelar que la deuda existe.
    /// </summary>
    public static void EnsureCanAccess(ICurrentUserService currentUser, Guid debtOwnerId)
    {
        var userId = currentUser.UserId
                     ?? throw new UnauthorizedException("User is not authenticated");

        if (userId != debtOwnerId && !currentUser.CanManageAllDebts)
            throw new NotFoundException("Debt not found");
    }
}