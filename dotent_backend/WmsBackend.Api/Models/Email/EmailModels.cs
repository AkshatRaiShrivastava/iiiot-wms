namespace WmsBackend.Api.Models.Email
{
    public class EmailSettings
    {
        public string SmtpHost { get; set; } = "smtp.gmail.com";
        public int SmtpPort { get; set; } = 587;
        public bool EnableSsl { get; set; } = true;
        public string SenderName { get; set; } = "WMS Logistics Operations";
        public string SenderEmail { get; set; } = "notifications@wms-hub.com";
        public string UserName { get; set; } = "";
        public string Password { get; set; } = "";
        public int TimeoutSeconds { get; set; } = 30;
        public bool IsEnabled { get; set; } = true;
    }

    public class EmailAttachment
    {
        public string FileName { get; set; } = string.Empty;
        public byte[] Content { get; set; } = Array.Empty<byte>();
        public string ContentType { get; set; } = "application/octet-stream";
    }

    public class EmailMessage
    {
        public List<string> To { get; set; } = new();
        public List<string> Cc { get; set; } = new();
        public List<string> Bcc { get; set; } = new();
        public string Subject { get; set; } = string.Empty;
        public string HtmlBody { get; set; } = string.Empty;
        public string? PlainTextBody { get; set; }
        public List<EmailAttachment> Attachments { get; set; } = new();
        public string? EntityType { get; set; }
        public string? EntityId { get; set; }
    }

    public class EmailSendResult
    {
        public bool IsSuccess { get; set; }
        public string? MessageId { get; set; }
        public string? ErrorMessage { get; set; }
        public DateTime AttemptedAt { get; set; } = DateTime.UtcNow;
        public double DurationMs { get; set; }

        public static EmailSendResult Success(string? messageId = null, double durationMs = 0)
        {
            return new EmailSendResult
            {
                IsSuccess = true,
                MessageId = messageId,
                DurationMs = durationMs
            };
        }

        public static EmailSendResult Failure(string errorMessage, double durationMs = 0)
        {
            return new EmailSendResult
            {
                IsSuccess = false,
                ErrorMessage = errorMessage,
                DurationMs = durationMs
            };
        }
    }
}
