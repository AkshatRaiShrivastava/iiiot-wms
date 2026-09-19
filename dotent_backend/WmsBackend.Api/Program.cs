using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using WmsBackend.Api.Data;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Implementations;
using WmsBackend.Api.Services.Interfaces;

var builder = WebApplication.CreateBuilder(args);

// Configure Kestrel to listen on port 8082
builder.WebHost.ConfigureKestrel(options =>
{
    options.ListenLocalhost(8082);
});

// Configure EF Core (In-Memory by default, or SQL Server if connection string exists)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (!string.IsNullOrEmpty(connectionString))
{
    builder.Services.AddDbContext<WmsDbContext>(options =>
        options.UseSqlServer(connectionString));
}
else
{
    builder.Services.AddDbContext<WmsDbContext>(options =>
        options.UseInMemoryDatabase("WmsDatabase"));
}

// Register HttpContextAccessor for dynamic audit logging (capturing logged-in user ID)
builder.Services.AddHttpContextAccessor();

// Register Repository & Service Pattern for SOLID Clean Architecture
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IInboundService, InboundService>();
builder.Services.AddScoped<IInventoryService, InventoryService>();
builder.Services.AddScoped<IOutboundService, OutboundService>();
builder.Services.AddScoped<ILogisticsService, LogisticsService>();
builder.Services.AddScoped<ISkillService, SkillService>();

// Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Configure JSON serialization (camelCase property names)
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Seed Database
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<WmsDbContext>();
    DbInitializer.Initialize(context);
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");
app.UseAuthorization();
app.MapControllers();

app.Run();
