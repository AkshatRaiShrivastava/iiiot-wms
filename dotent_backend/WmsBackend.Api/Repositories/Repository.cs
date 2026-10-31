using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Repositories;

public class Repository<T> : IRepository<T> where T : class
{
    protected readonly WmsDbContext _context;
    protected readonly IHttpContextAccessor? _httpContextAccessor;

    public Repository(WmsDbContext context, IHttpContextAccessor? httpContextAccessor = null)
    {
        _context = context;
        _httpContextAccessor = httpContextAccessor;
    }

    private bool IsAdminCaller()
    {
        var httpContext = _httpContextAccessor?.HttpContext;
        if (httpContext == null) return true; // Internal calls default to admin view

        // 1. Explicit query parameter ?includeDeleted=true
        if (httpContext.Request.Query.TryGetValue("includeDeleted", out var inc) &&
            bool.TryParse(inc, out var incBool) && incBool)
        {
            return true;
        }

        // 2. Request Header X-User-Role / Current-User-Role
        var roleHeader = httpContext.Request.Headers["X-User-Role"].ToString();
        if (string.IsNullOrEmpty(roleHeader))
        {
            roleHeader = httpContext.Request.Headers["Current-User-Role"].ToString();
        }

        if (!string.IsNullOrEmpty(roleHeader))
        {
            var r = roleHeader.ToLower();
            if (r.Contains("admin") || r.Contains("superuser") || r.Contains("manager") || r.Contains("lead") || r.Contains("officer") || r.Contains("director"))
            {
                return true;
            }
        }

        // 3. User Id header lookup in UserProfiles
        var userIdHeader = httpContext.Request.Headers["X-User-Id"].ToString();
        if (!string.IsNullOrEmpty(userIdHeader))
        {
            var profile = _context.UserProfiles.FirstOrDefault(p => p.UserId == userIdHeader || p.Id == userIdHeader || p.Username == userIdHeader);
            if (profile != null && !string.IsNullOrEmpty(profile.Role))
            {
                var r = profile.Role.ToLower();
                if (r.Contains("admin") || r.Contains("superuser") || r.Contains("manager") || r.Contains("lead") || r.Contains("officer") || r.Contains("director"))
                {
                    return true;
                }
            }
        }

        return false;
    }

    private string GetCurrentUserId()
    {
        var httpContext = _httpContextAccessor?.HttpContext;
        if (httpContext != null)
        {
            var headerUserId = httpContext.Request.Headers["X-User-Id"].ToString();
            if (!string.IsNullOrEmpty(headerUserId)) return headerUserId;
        }
        return "Admin";
    }

    public virtual async Task<IEnumerable<T>> GetAllAsync()
    {
        var list = await _context.Set<T>().ToListAsync();
        if (IsAdminCaller())
        {
            // Admins see ALL records (active + soft-deleted)
            return list;
        }

        // Non-admins see ONLY active, non-deleted records
        return list.Where(item =>
        {
            var isDelProp = item.GetType().GetProperty("IsDeleted");
            if (isDelProp != null)
            {
                var val = isDelProp.GetValue(item);
                if (val is bool b && b) return false;
            }

            var statusProp = item.GetType().GetProperty("Status");
            if (statusProp != null)
            {
                var val = statusProp.GetValue(item) as string;
                if (!string.IsNullOrEmpty(val) && val.Equals("Deleted", StringComparison.OrdinalIgnoreCase)) return false;
            }

            var isActiveProp = item.GetType().GetProperty("IsActive");
            if (isActiveProp != null)
            {
                var val = isActiveProp.GetValue(item);
                if (val is bool b && !b) return false;
            }

            return true;
        }).ToList();
    }

    public virtual async Task<T?> GetByIdAsync(string id)
    {
        var item = await _context.Set<T>().FindAsync(id);
        if (item == null) return null;

        if (IsAdminCaller())
        {
            return item;
        }

        // Check if item is soft-deleted
        var isDelProp = item.GetType().GetProperty("IsDeleted");
        if (isDelProp != null && isDelProp.GetValue(item) is bool b && b)
        {
            return null;
        }

        var statusProp = item.GetType().GetProperty("Status");
        if (statusProp != null && statusProp.GetValue(item) is string s && s.Equals("Deleted", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        return item;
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
                    item.GrnItemId = grn.Id;
                    if (string.IsNullOrEmpty(item.Id)) item.Id = Guid.NewGuid().ToString("N")[..8];
                    var existingItem = await _context.GrnLineItems.FindAsync(item.Id);
                    if (existingItem != null)
                    {
                        _context.Entry(existingItem).CurrentValues.SetValues(item);
                    }
                    else
                    {
                        _context.GrnLineItems.Add(item);
                    }
                }
            }
            else if (entity is PurchaseOrder po)
            {
                foreach (var item in po.LineItems)
                {
                    item.PurchaseOrderId = po.Id;
                    if (string.IsNullOrEmpty(item.Id)) item.Id = Guid.NewGuid().ToString("N")[..8];
                    var existingItem = await _context.PoLineItems.FindAsync(item.Id);
                    if (existingItem != null)
                    {
                        _context.Entry(existingItem).CurrentValues.SetValues(item);
                    }
                    else
                    {
                        _context.PoLineItems.Add(item);
                    }
                }
            }
            else if (entity is AsnNotice asn)
            {
                foreach (var item in asn.Items)
                {
                    item.AsnNoticeId = asn.Id;
                    if (string.IsNullOrEmpty(item.Id)) item.Id = Guid.NewGuid().ToString("N")[..8];
                    var existingItem = await _context.AsnLineItems.FindAsync(item.Id);
                    if (existingItem != null)
                    {
                        _context.Entry(existingItem).CurrentValues.SetValues(item);
                    }
                    else
                    {
                        _context.AsnLineItems.Add(item);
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
            var now = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            var activeUserId = GetCurrentUserId();

            // 1. Set IsDeleted = true
            var isDelProp = item.GetType().GetProperty("IsDeleted");
            if (isDelProp != null && (isDelProp.PropertyType == typeof(bool) || isDelProp.PropertyType == typeof(bool?)))
            {
                isDelProp.SetValue(item, true);
            }

            // 2. Set DeletedAt & DeletedBy
            var delAtProp = item.GetType().GetProperty("DeletedAt");
            if (delAtProp != null && delAtProp.PropertyType == typeof(string))
            {
                delAtProp.SetValue(item, now);
            }

            var delByProp = item.GetType().GetProperty("DeletedBy");
            if (delByProp != null && delByProp.PropertyType == typeof(string))
            {
                delByProp.SetValue(item, activeUserId);
            }

            // 3. Mark Status or IsActive
            var statusProp = item.GetType().GetProperty("Status");
            if (statusProp != null && statusProp.PropertyType == typeof(string))
            {
                statusProp.SetValue(item, "Deleted");
            }

            var isActiveProp = item.GetType().GetProperty("IsActive");
            if (isActiveProp != null && (isActiveProp.PropertyType == typeof(bool) || isActiveProp.PropertyType == typeof(bool?)))
            {
                isActiveProp.SetValue(item, false);
            }

            // 4. Cascade soft delete to child items
            if (item is PurchaseOrder po)
            {
                foreach (var line in po.LineItems)
                {
                    line.IsDeleted = true;
                    line.DeletedAt = now;
                    line.DeletedBy = activeUserId;
                }
            }
            else if (item is AsnNotice asn)
            {
                foreach (var line in asn.Items)
                {
                    line.IsDeleted = true;
                    line.DeletedAt = now;
                    line.DeletedBy = activeUserId;
                }
            }
            else if (item is GrnItem grn)
            {
                foreach (var line in grn.LineItems)
                {
                    line.IsDeleted = true;
                    line.DeletedAt = now;
                    line.DeletedBy = activeUserId;
                }
            }

            _context.Entry(item).State = EntityState.Modified;
            await _context.SaveChangesAsync();
            return true;
        }
        return false;
    }
}

