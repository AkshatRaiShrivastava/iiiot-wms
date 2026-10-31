using System.Security;
using System.Text;

namespace WmsBackend.Api.Services.Devices.Formatters;

public interface IOracleXmlLabelFormatter
{
    string Format(string formatName, string printerName, Dictionary<string, string> variableData, int copies = 1);
}

public class OracleXmlLabelFormatter : IOracleXmlLabelFormatter
{
    public string Format(string formatName, string printerName, Dictionary<string, string> variableData, int copies = 1)
    {
        string safeFormat = string.IsNullOrWhiteSpace(formatName) ? "GENERIC_WMS_LABEL" : formatName;
        string safePrinter = string.IsNullOrWhiteSpace(printerName) ? "DEFAULT_PRINTER" : printerName;
        int safeCopies = Math.Max(1, copies);

        var sb = new StringBuilder();
        sb.AppendLine("<?xml version=\"1.0\" standalone=\"no\"?>");
        sb.AppendLine("<!DOCTYPE labels SYSTEM \"label.dtd\">");
        sb.AppendLine($"<labels _FORMAT=\"{SecurityElement.Escape(safeFormat)}\" _QUANTITY=\"{safeCopies}\" _PRINTERNAME=\"{SecurityElement.Escape(safePrinter)}\">");
        sb.AppendLine("  <label>");

        if (variableData != null)
        {
            foreach (var kvp in variableData)
            {
                string safeKey = SecurityElement.Escape(kvp.Key);
                string safeVal = SecurityElement.Escape(kvp.Value ?? string.Empty);
                sb.AppendLine($"    <variable name=\"{safeKey}\">{safeVal}</variable>");
            }
        }

        sb.AppendLine("  </label>");
        sb.AppendLine("</labels>");

        return sb.ToString();
    }
}
