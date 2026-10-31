using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using WmsBackend.Api.Data;
using WmsBackend.Api.Middleware;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Devices;
using WmsBackend.Api.Services.Devices.Formatters;
using WmsBackend.Api.Services.Devices.Implementations;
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

// Configure EmailSettings from appsettings.json
builder.Services.Configure<WmsBackend.Api.Models.Email.EmailSettings>(
    builder.Configuration.GetSection("EmailSettings"));

// Register Repository & Service Pattern for SOLID Clean Architecture
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IInboundService, InboundService>();
builder.Services.AddScoped<IInventoryService, InventoryService>();
builder.Services.AddScoped<IOutboundService, OutboundService>();
builder.Services.AddScoped<IOracleStageOrderService, OracleStageOrderService>();
builder.Services.AddScoped<ILogisticsService, LogisticsService>();
builder.Services.AddScoped<ISkillService, SkillService>();
builder.Services.AddScoped<ILpnRuleEngineService, LpnRuleEngineService>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<IEmailTemplateEngine, HtmlEmailTemplateEngine>();
builder.Services.AddScoped<IWmsNotificationService, WmsNotificationService>();
builder.Services.AddScoped<IInAppNotificationService, InAppNotificationService>();
builder.Services.AddScoped<IMentionNotificationService, MentionNotificationService>();
builder.Services.AddScoped<IQaRejectionService, QaRejectionService>();
builder.Services.AddScoped<IRmaService, RmaService>();
builder.Services.AddScoped<IInventoryTransactionService, InventoryTransactionService>();
builder.Services.AddScoped<ISecurityLogService, SecurityLogService>();
builder.Services.AddScoped<ILpnNestingService, LpnNestingService>();
builder.Services.AddScoped<ILotGenealogyService, LotGenealogyService>();
builder.Services.AddScoped<IRtvService, RtvService>();

// Oracle WMS Multi-Mode Device Printing Engine (Mode A, Mode B, Mode C)
builder.Services.AddSingleton<IZplTemplateFormatter, ZplTemplateFormatter>();
builder.Services.AddSingleton<IOracleXmlLabelFormatter, OracleXmlLabelFormatter>();
builder.Services.AddScoped<IPrintDispatcher, RawSocketPrintDispatcher>();
builder.Services.AddScoped<IPrintDispatcher, XmlFileDropPrintDispatcher>();
builder.Services.AddScoped<IPrintDispatcher, DirectXmlSocketDispatcher>();
builder.Services.AddScoped<IPrintDispatchRouter, PrintDispatchRouter>();
builder.Services.AddScoped<IDeviceMappingService, DeviceMappingService>();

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

app.UseMiddleware<GlobalExceptionMiddleware>();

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
