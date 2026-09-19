using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Data;
using WmsBackend.Api.Repositories;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
public abstract class ApiControllerBase<TEntity> : ControllerBase where TEntity : class
{
    protected readonly IRepository<TEntity> _repository;
    protected readonly WmsDbContext? _context;

    protected ApiControllerBase(IRepository<TEntity> repository)
    {
        _repository = repository;
    }

    protected ApiControllerBase(WmsDbContext context)
    {
        _context = context;
        _repository = new Repository<TEntity>(context);
    }

    protected abstract string GetEntityId(TEntity entity);

    [HttpGet]
    public virtual async Task<IActionResult> GetAll()
    {
        var items = await _repository.GetAllAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public virtual async Task<IActionResult> GetById(string id)
    {
        var item = await _repository.GetByIdAsync(id);
        if (item == null)
        {
            return NotFound(new { message = $"Entity {typeof(TEntity).Name} with ID {id} not found" });
        }
        return Ok(new { data = item });
    }

    [HttpPost]
    public virtual async Task<IActionResult> Create([FromBody] TEntity entity)
    {
        if (entity == null)
        {
            return BadRequest(new { message = "Invalid payload" });
        }
        var created = await _repository.CreateAsync(entity);
        return Ok(new { data = created });
    }

    [HttpPut("{id}")]
    public virtual async Task<IActionResult> Update(string id, [FromBody] TEntity entity)
    {
        if (entity == null)
        {
            return BadRequest(new { message = "Invalid payload" });
        }

        var updated = await _repository.UpdateAsync(id, entity);
        return Ok(new { data = updated });
    }

    [HttpDelete("{id}")]
    public virtual async Task<IActionResult> Delete(string id)
    {
        var success = await _repository.DeleteAsync(id);
        return Ok(new { data = success });
    }
}
