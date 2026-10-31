namespace WmsBackend.Api.Services.Devices.Formatters;

public interface IZplTemplateFormatter
{
    string Format(string rawZplTemplate, Dictionary<string, string> variableData, int copies = 1);
}

public class ZplTemplateFormatter : IZplTemplateFormatter
{
    public string Format(string rawZplTemplate, Dictionary<string, string> variableData, int copies = 1)
    {
        if (string.IsNullOrWhiteSpace(rawZplTemplate))
        {
            rawZplTemplate = "^XA\n"
                           + "^FO50,50^ADN,36,20^FDCOLD STORAGE WMS PALLET LPN^FS\n"
                           + "^FO50,100^BY3^BCN,100,Y,N,N^FD>:#LPN_NUMBER#^FS\n"
                           + "^FO50,230^ADN,18,10^FDSKU: #SKU_CODE#  LOT: #LOT_NO#^FS\n"
                           + "^FO50,260^ADN,18,10^FDQTY: #QTY# #UOM#  LOC: #LOCATOR#^FS\n"
                           + "^XZ";
        }

        string result = rawZplTemplate;

        if (variableData != null)
        {
            foreach (var kvp in variableData)
            {
                string token = $"#{kvp.Key}#";
                result = result.Replace(token, kvp.Value ?? string.Empty, StringComparison.OrdinalIgnoreCase);
            }
        }

        // Handle copies with standard ZPL ^PQ command if copies > 1 and not already defined
        if (copies > 1 && !result.Contains("^PQ", StringComparison.OrdinalIgnoreCase))
        {
            int lastXz = result.LastIndexOf("^XZ", StringComparison.OrdinalIgnoreCase);
            if (lastXz >= 0)
            {
                result = result.Insert(lastXz, $"^PQ{copies}\n");
            }
            else
            {
                result += $"\n^PQ{copies}\n^XZ";
            }
        }

        return result;
    }
}
