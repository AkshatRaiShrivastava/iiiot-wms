using System.Net;
using System.Text.Json;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Middleware;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context, IServiceProvider serviceProvider)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred at {Path}", context.Request.Path);
            await HandleExceptionAsync(context, ex, serviceProvider);
        }
    }

    private static async Task HandleExceptionAsync(HttpContext context, Exception exception, IServiceProvider serviceProvider)
    {
        string traceId = Guid.NewGuid().ToString("N")[..12];

        try
        {
            using var scope = serviceProvider.CreateScope();
            var logService = scope.ServiceProvider.GetRequiredService<ISecurityLogService>();

            string? userId = context.Request.Headers["X-User-Id"].FirstOrDefault();
            string? userName = context.Request.Headers["X-User-Name"].FirstOrDefault();
            string? userRole = context.Request.Headers["X-User-Role"].FirstOrDefault();
            string? ip = context.Connection.RemoteIpAddress?.ToString();

            await logService.LogSystemErrorAsync(
                source: exception.TargetSite?.DeclaringType?.Name ?? "API",
                message: exception.Message,
                exceptionType: exception.GetType().Name,
                stackTrace: exception.StackTrace,
                path: context.Request.Path,
                httpMethod: context.Request.Method,
                statusCode: (int)HttpStatusCode.InternalServerError,
                userId: userId,
                userName: userName,
                userRole: userRole,
                ipAddress: ip
            );
        }
        catch (Exception logEx)
        {
            Console.WriteLine($"[GlobalExceptionMiddleware] Failed to write to SystemErrorLogs: {logEx.Message}");
        }

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;

        var response = new
        {
            success = false,
            message = "An internal server error occurred. This error has been logged to the system audit repository.",
            traceId,
            error = exception.Message
        };

        var json = JsonSerializer.Serialize(response);
        await context.Response.WriteAsync(json);
    }
}
