using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;

namespace WmsBackend.Api.Repositories;

public class Repository<T> : IRepository<T> where T : class
{
    protected readonly WmsDbContext _context;

    public Repository(WmsDbContext context)
    {
        _context = context;
    }

    public virtual async Task<IEnumerable<T>> GetAllAsync()
    {
        return await _context.Set<T>().ToListAsync();
    }

    public virtual async Task<T?> GetByIdAsync(string id)
    {
        return await _context.Set<T>().FindAsync(id);
    }

    public virtual async Task<T> CreateAsync(T entity)
    {
        var idProp = typeof(T).GetProperty("Id");
        if (idProp != null && idProp.PropertyType == typeof(string))
        {
            var currentVal = idProp.GetValue(entity) as string;
            if (string.IsNullOrEmpty(currentVal))
            {
                idProp.SetValue(entity, Guid.NewGuid().ToString("N")[..8]);
            }
        }
        _context.Set<T>().Add(entity);
        await _context.SaveChangesAsync();
        return entity;
    }

    public virtual async Task<T> UpdateAsync(string id, T entity)
    {
        var existing = await _context.Set<T>().FindAsync(id);
        if (existing == null)
        {
            _context.Set<T>().Add(entity);
        }
        else
        {
            _context.Entry(existing).CurrentValues.SetValues(entity);
        }
        await _context.SaveChangesAsync();
        return entity;
    }

    public virtual async Task<bool> DeleteAsync(string id)
    {
        var item = await _context.Set<T>().FindAsync(id);
        if (item != null)
        {
            _context.Set<T>().Remove(item);
            await _context.SaveChangesAsync();
            return true;
        }
        return false;
    }
}
