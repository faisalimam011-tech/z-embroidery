/**
 * Helper to export CSV and sync with Google Apps Script Web App
 */

export const exportToCSV = (filename, rows, headers) => {
  if (!rows || !rows.length) {
    alert("Koi data nahi hai export karne ke liye.");
    return;
  }

  const csvContent = [
    headers.join(","),
    ...rows.map(row => 
      headers.map(header => {
        const val = row[header] !== undefined && row[header] !== null ? String(row[header]) : "";
        // Escape quotes
        const escaped = val.replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(",")
    )
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const syncWithGoogleSheets = async (
  scriptUrl, 
  workData, 
  labourData, 
  expenseData = [], 
  paymentData = [],
  actionReason = 'Realtime Cloud Sync',
  clientList = [],
  extraPayload = {}
) => {
  if (!scriptUrl) {
    return { success: false, message: "Google Apps Script URL set nahi hai." };
  }

  const payload = {
    action: "syncAll",
    actionReason: actionReason,
    workData: workData,
    labourData: labourData,
    expenseData: expenseData,
    paymentData: paymentData,
    clientList: clientList,
    ...extraPayload
  };

  try {
    // text/plain prevents CORS preflight OPTIONS request that Google Apps Script fails on
    await fetch(scriptUrl, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });

    return { success: true, message: "Data Google Sheets me save ho gaya!" };
  } catch (err) {
    console.error("Google Sheets sync error:", err);
    throw err;
  }
};

export const fetchFromGoogleSheets = async (scriptUrl) => {
  if (!scriptUrl) {
    return null;
  }

  try {
    const response = await fetch(scriptUrl, {
      method: "GET",
      headers: {
        "Accept": "application/json"
      }
    });
    
    if (!response.ok) {
      throw new Error(`Google Sheets fetch failed: ${response.status}`);
    }
    const result = await response.json();
    return result;
  } catch (err) {
    console.error("Google Sheets fetch error:", err);
    throw err;
  }
};
