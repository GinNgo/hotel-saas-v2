using System.Linq.Expressions;

namespace HotelSaas.Application.Common.Models;

/// <summary>Shared paging and ordering primitives. Handlers whitelist fields on scoped queries.</summary>
public static class ListQuery
{
    public const int DefaultSize = 10;

    public static int Size(int size, int maximum = 100) =>
        size < 1 ? DefaultSize : Math.Min(size, maximum);

    public static int Offset(int page, int size) =>
        (int)Math.Min(int.MaxValue, (long)(Math.Max(1, page) - 1) * size);

    // Npgsql translates Regex.IsMatch to PostgreSQL's ~ operator. Only fixed character
    // classes and literal letters, digits and spaces enter this pattern, never user regex syntax.
    public static string? NamePattern(string term)
    {
        if (term.Length > 150 || !term.All(c => char.IsLetterOrDigit(c) || c == ' ')) return null;

        return string.Concat(term.Select(c => c switch
        {
            'a' => "[aàáạảãâầấậẩẫăằắặẳẵ]",
            'd' => "[dđ]",
            'e' => "[eèéẹẻẽêềếệểễ]",
            'i' => "[iìíịỉĩ]",
            'o' => "[oòóọỏõôồốộổỗơờớợởỡ]",
            'u' => "[uùúụủũưừứựửữ]",
            'y' => "[yỳýỵỷỹ]",
            _ => c.ToString()
        }));
    }

    public static bool Descending(string? direction) =>
        string.Equals(direction?.Trim(), "desc", StringComparison.OrdinalIgnoreCase);

    public static IOrderedQueryable<T> OrderField<T, TKey>(
        this IQueryable<T> rows, Expression<Func<T, TKey>> field, string? direction) =>
        Descending(direction) ? rows.OrderByDescending(field) : rows.OrderBy(field);

    public static IOrderedEnumerable<T> OrderItems<T, TKey>(
        this IEnumerable<T> rows, Func<T, TKey> field, string? direction) =>
        Descending(direction) ? rows.OrderByDescending(field) : rows.OrderBy(field);
}
