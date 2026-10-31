using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces
{
    public interface IEmailTemplateEngine
    {
        string RenderGrnReceiptHtml(GrnItem grn, ClientCompany? client);
        string RenderPoDispatchHtml(PurchaseOrder po, ClientCompany? client);
        string RenderAsnNoticeHtml(AsnNotice asn, ClientCompany? client, string actionType = "ASN_DISPATCH");
        string RenderVarianceAlertHtml(GrnItem grn, ClientCompany? client, string varianceSummary);
        string RenderGenericHtml(string title, string subtitle, string contentHtml);
    }
}
