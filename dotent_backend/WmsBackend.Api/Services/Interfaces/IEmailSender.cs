using WmsBackend.Api.Models.Email;

namespace WmsBackend.Api.Services.Interfaces
{
    public interface IEmailSender
    {
        Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
        Task<EmailSendResult> TestConnectionAsync(string recipientEmail, CancellationToken cancellationToken = default);
    }
}
