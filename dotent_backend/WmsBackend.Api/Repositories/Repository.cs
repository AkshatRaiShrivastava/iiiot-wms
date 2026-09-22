using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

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
        EnsureEntityAndChildIds(entity);
        _context.Set<T>().Add(entity);
        await _context.SaveChangesAsync();
        return entity;
    }

    private static void EnsureEntityAndChildIds(object? entity)
    {
        if (entity == null) return;

        var idProp = entity.GetType().GetProperty("Id");
        if (idProp != null && idProp.PropertyType == typeof(string))
        {
            var currentVal = idProp.GetValue(entity) as string;
            if (string.IsNullOrEmpty(currentVal))
            {
                idProp.SetValue(entity, Guid.NewGuid().ToString("N")[..8]);
            }
        }

        foreach (var prop in entity.GetType().GetProperties())
        {
            if (prop.PropertyType != typeof(string) && typeof(System.Collections.IEnumerable).IsAssignableFrom(prop.PropertyType))
            {
                if (prop.GetValue(entity) is System.Collections.IEnumerable collection)
                {
                    foreach (var item in collection)
                    {
                        if (item != null)
                        {
                            var childIdProp = item.GetType().GetProperty("Id");
                            if (childIdProp != null && childIdProp.PropertyType == typeof(string))
                            {
                                var childId = childIdProp.GetValue(item) as string;
                                if (string.IsNullOrEmpty(childId))
                                {
                                    childIdProp.SetValue(item, Guid.NewGuid().ToString("N")[..8]);
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    public virtual async Task<T> UpdateAsync(string id, T entity)
    {
        var existing = await _context.Set<T>().FindAsync(id);
        if (existing == null)
        {
            EnsureEntityAndChildIds(entity);
            _context.Set<T>().Add(entity);
        }
        else
        {
            _context.Entry(existing).CurrentValues.SetValues(entity);

            // Synchronize and update child collections if present
            if (entity is GrnItem grn)
            {
                foreach (var item in grn.LineItems)
                {
                    if (!string.IsNullOrEmpty(item.Id))
                    {
                        var existingItem = await _context.GrnLineItems.FindAsync(item.Id);
                        if (existingItem != null)
                        {
                            _context.Entry(existingItem).CurrentValues.SetValues(item);
                        }
                    }
                }
            }
            else if (entity is PurchaseOrder po)
            {
                foreach (var item in po.LineItems)
                {
                    if (!string.IsNullOrEmpty(item.Id))
                    {
                        var existingItem = await _context.PoLineItems.FindAsync(item.Id);
                        if (existingItem != null)
                        {
                            _context.Entry(existingItem).CurrentValues.SetValues(item);
                        }
                    }
                }
            }
            else if (entity is AsnNotice asn)
            {
                foreach (var item in asn.Items)
                {
                    if (!string.IsNullOrEmpty(item.Id))
                    {
                        var existingItem = await _context.AsnLineItems.FindAsync(item.Id);
                        if (existingItem != null)
                        {
                            _context.Entry(existingItem).CurrentValues.SetValues(item);
                        }
                    }
                }
            }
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
