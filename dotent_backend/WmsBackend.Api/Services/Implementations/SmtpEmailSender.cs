using System.Diagnostics;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;
using MimeKit.Text;
using WmsBackend.Api.Models.Email;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations
{
    public class SmtpEmailSender : IEmailSender
    {
        private readonly EmailSettings _settings;
        private readonly ILogger<SmtpEmailSender> _logger;

        public SmtpEmailSender(IOptions<EmailSettings> settings, ILogger<SmtpEmailSender> logger)
        {
            _settings = settings.Value;
            _logger = logger;
        }

        public async Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            if (!_settings.IsEnabled)
            {
                _logger.LogWarning("Email sending is currently disabled in EmailSettings configuration.");
                return EmailSendResult.Failure("Email service is disabled in configuration.");
            }

            if (message.To == null || message.To.Count == 0)
            {
                return EmailSendResult.Failure("Recipient email address list is empty.");
            }

            var stopwatch = Stopwatch.StartNew();

            try
            {
                var mimeMessage = new MimeMessage();
                
                // From Address
                var senderAddress = !string.IsNullOrWhiteSpace(_settings.SenderEmail) 
                    ? _settings.SenderEmail 
                    : "noreply@wms-hub.com";
                mimeMessage.From.Add(new MailboxAddress(_settings.SenderName, senderAddress));

                // Recipients
                foreach (var to in message.To.Where(t => !string.IsNullOrWhiteSpace(t)))
                {
                    mimeMessage.To.Add(MailboxAddress.Parse(to.Trim()));
                }

                foreach (var cc in message.Cc.Where(c => !string.IsNullOrWhiteSpace(c)))
                {
                    mimeMessage.Cc.Add(MailboxAddress.Parse(cc.Trim()));
                }

                foreach (var bcc in message.Bcc.Where(b => !string.IsNullOrWhiteSpace(b)))
                {
                    mimeMessage.Bcc.Add(MailboxAddress.Parse(bcc.Trim()));
                }

                mimeMessage.Subject = message.Subject ?? "WMS Notification";

                // Build Body & Multi-part Attachments
                var builder = new BodyBuilder();
                if (!string.IsNullOrEmpty(message.HtmlBody))
                {
                    builder.HtmlBody = message.HtmlBody;
                }
                if (!string.IsNullOrEmpty(message.PlainTextBody))
                {
                    builder.TextBody = message.PlainTextBody;
                }

                if (message.Attachments != null && message.Attachments.Count > 0)
                {
                    foreach (var att in message.Attachments)
                    {
                        if (att.Content != null && att.Content.Length > 0)
                        {
                            builder.Attachments.Add(att.FileName, att.Content, ContentType.Parse(att.ContentType));
                        }
                    }
                }

                mimeMessage.Body = builder.ToMessageBody();

                using var client = new SmtpClient();
                client.Timeout = _settings.TimeoutSeconds * 1000;

                // Determine SecureSocketOptions based on port and SSL config
                var secureOption = _settings.SmtpPort switch
                {
                    465 => SecureSocketOptions.SslOnConnect,
                    587 => SecureSocketOptions.StartTlsWhenAvailable,
                    25 => SecureSocketOptions.StartTlsWhenAvailable,
                    _ => _settings.EnableSsl ? SecureSocketOptions.Auto : SecureSocketOptions.None
                };

                _logger.LogInformation("Connecting to SMTP Server {Host}:{Port} using {SecurityOption}...", 
                    _settings.SmtpHost, _settings.SmtpPort, secureOption);

                await client.ConnectAsync(_settings.SmtpHost, _settings.SmtpPort, secureOption, cancellationToken);

                // Authenticate if username and password are provided
                if (!string.IsNullOrEmpty(_settings.UserName) && !string.IsNullOrEmpty(_settings.Password))
                {
                    await client.AuthenticateAsync(_settings.UserName, _settings.Password, cancellationToken);
                }

                var response = await client.SendAsync(mimeMessage, cancellationToken);
                await client.DisconnectAsync(true, cancellationToken);

                stopwatch.Stop();
                _logger.LogInformation("Email '{Subject}' dispatched successfully to [{Recipients}] in {DurationMs}ms. Response: {Response}",
                    message.Subject, string.Join(", ", message.To), stopwatch.ElapsedMilliseconds, response);

                return EmailSendResult.Success(mimeMessage.MessageId, stopwatch.ElapsedMilliseconds);
            }
            catch (Exception ex)
            {
                stopwatch.Stop();
                _logger.LogError(ex, "Failed to send email '{Subject}' to [{Recipients}]. Error: {Error}",
                    message.Subject, string.Join(", ", message.To), ex.Message);

                return EmailSendResult.Failure($"SMTP Error: {ex.Message}", stopwatch.ElapsedMilliseconds);
            }
        }

        public async Task<EmailSendResult> TestConnectionAsync(string recipientEmail, CancellationToken cancellationToken = default)
        {
            var testMessage = new EmailMessage
            {
                To = new List<string> { recipientEmail },
                Subject = "✓ WMS SMTP Connection Test Verification",
                HtmlBody = $@"
                    <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #000; padding: 20px; border-radius: 8px;'>
                        <h2 style='color: #000; margin-top: 0;'>✓ SMTP Connection Successful</h2>
                        <p>This is an automated test message from your <strong>WMS Cold-Chain Logistics Hub</strong>.</p>
                        <div style='background: #f4f4f5; padding: 12px; border-radius: 6px; font-size: 13px; font-family: monospace;'>
                            <strong>Host:</strong> {_settings.SmtpHost}<br/>
                            <strong>Port:</strong> {_settings.SmtpPort}<br/>
                            <strong>SSL/TLS:</strong> {_settings.EnableSsl}<br/>
                            <strong>Sender:</strong> {_settings.SenderName} &lt;{_settings.SenderEmail}&gt;<br/>
                            <strong>Timestamp:</strong> {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC
                        </div>
                        <p style='margin-top: 15px; font-size: 12px; color: #71717a;'>Your email notification subsystem is now properly connected and ready to transmit live GRN receipts, PO orders, and automated variance alerts.</p>
                    </div>",
                PlainTextBody = $"WMS SMTP Connection Test. Host: {_settings.SmtpHost}:{_settings.SmtpPort}. Tested at {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC."
            };

            return await SendAsync(testMessage, cancellationToken);
        }
    }
}
