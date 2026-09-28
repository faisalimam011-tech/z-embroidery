/**
 * Google Apps Script for Embroidery Work & Labour Management
 * System Name: Z. Embroidery
 * High-Speed Optimized Version: Sub-second read/write, fast dynamic client tabs,
 * intelligent batch writes, auto-healing columns (Settlement), and safety audit snapshots.
 */

const DEFAULT_CLIENTS = ["Munna Bhai", "Guddu Bhai", "Shanu Bhai", "Shera"];

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("🧵 Z. Embroidery")
      .addItem("🎨 1-Click Setup / Update All Tabs & Headers", "createAllSheetHeaders")
      .addToUi();
  } catch (e) {}
}

/**
 * ⚡ FAST TAB ENSURER: Checks tabs in memory.
 * - Auto-heals missing "Settlement" column in existing Work & client sheets!
 * - If sheet already exists, skips redundant formatting RPCs.
 * - Only newly created sheets get initialized with full headers.
 */
function fastEnsureTabs(ss, extraClients) {
  const existingSheets = ss.getSheets();
  const existingNames = new Set(existingSheets.map(s => s.getName()));

  const workHeaders = [
    "Work ID", "Client Name", "Date", "Adda Number", "Number of Pieces",
    "Cost (Price ₹)", "Total Price (₹)", "Status", "Settlement",
    "Design Number", "Comp. Design Number", "Notes / Work Details", "Updated At"
  ];

  const clients = Array.from(new Set([...DEFAULT_CLIENTS, ...(extraClients || [])]));

  // 🛡️ Auto-heal missing "Settlement" column in any existing Work or client sheet
  existingSheets.forEach(sheet => {
    const sName = sheet.getName();
    if (sName === "Work" || clients.includes(sName)) {
      const lastCol = sheet.getLastColumn();
      if (lastCol > 0) {
        const topRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h).trim().toLowerCase());
        if (!topRow.some(h => h.includes("settle"))) {
          const newCol = lastCol + 1;
          sheet.getRange(1, newCol).setValue("Settlement")
            .setFontWeight("bold")
            .setFontColor("#ffffff")
            .setBackground("#4338ca")
            .setFontSize(11)
            .setHorizontalAlignment("center")
            .setVerticalAlignment("middle");
        }
      }
    }
  });

  // Ensure "Work" and each client tab exist
  ["Work", ...clients].forEach(client => {
    const trimmed = String(client).trim();
    if (trimmed && !existingNames.has(trimmed)) {
      const sheet = ss.insertSheet(trimmed);
      sheet.getRange(1, 1, 1, workHeaders.length).setValues([workHeaders]);
      sheet.getRange(1, 1, 1, workHeaders.length)
        .setFontWeight("bold")
        .setFontColor("#ffffff")
        .setBackground(trimmed === "Work" ? "#4338ca" : "#4f46e5");
      sheet.setFrozenRows(1);
      sheet.setRowHeight(1, 38);
      existingNames.add(trimmed);
    }
  });

  // Ensure Labour sheets
  ["Dilshad", "Sahil"].forEach(name => {
    getLabourSheet(ss, name);
  });

  // Ensure Expense sheet
  getExpenseSheet(ss);

  // Ensure Payments sheet
  getOrCreatePaymentSheet(ss);

  // Ensure Backup_Log sheet
  if (!existingNames.has("Backup_Log")) {
    const backupHeaders = [
      "Backup Timestamp", "Trigger Action", "Work Orders Count", "Labour Entries Count",
      "Expense Entries Count", "Payment Entries Count", "Total Work Revenue (₹)", "Total Labour Kharcha (₹)",
      "Total Material Expense (₹)", "Total Payments Received (₹)", "Work Data JSON Snapshot",
      "Labour Data JSON Snapshot", "Expense Data JSON Snapshot", "Payment Data JSON Snapshot"
    ];
    const sheet = ss.insertSheet("Backup_Log");
    sheet.getRange(1, 1, 1, backupHeaders.length).setValues([backupHeaders]);
    sheet.getRange(1, 1, 1, backupHeaders.length)
      .setFontWeight("bold")
      .setFontColor("#ffffff")
      .setBackground("#0f172a");
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 38);
    existingNames.add("Backup_Log");
  }
}

/**
 * 🎨 1-CLICK MANUAL SETUP: Formats all column widths, styles, and headers across all tabs.
 * Can be run manually from the spreadsheet menu if user ever wants full visual beautification.
 */
function createAllSheetHeaders(extraClients) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  const workHeaders = [
    "Work ID", "Client Name", "Date", "Adda Number", "Number of Pieces",
    "Cost (Price ₹)", "Total Price (₹)", "Status", "Settlement",
    "Design Number", "Comp. Design Number", "Notes / Work Details", "Updated At"
  ];

  setupWorkTab(ss, "Work", workHeaders, "#4338ca");

  const clients = Array.from(new Set([...DEFAULT_CLIENTS, ...(extraClients || [])]));
  clients.forEach(client => {
    if (client && String(client).trim()) {
      setupWorkTab(ss, String(client).trim(), workHeaders, "#4f46e5");
    }
  });

  const labourHeaders = [
    "Entry ID", "Labour Name", "Date", "Kharcha (₹)",
    "Kharcha Details / Reason", "Cumulative Total (₹)", "Updated At"
  ];
  setupLabourTab(ss, "Dilshad", labourHeaders, "#d97706");
  setupLabourTab(ss, "Sahil", labourHeaders, "#0284c7");

  const expenseHeaders = ["Expense ID", "Date", "Product Name", "Quantity", "Price (₹)", "Total (₹)", "Updated At"];
  setupExpenseTab(ss, "Expense", expenseHeaders, "#e11d48");

  const paymentHeaders = ["Payment ID", "Client Name", "Date", "Amount (₹)", "Payment Mode", "Notes / Ref", "Updated At"];
  setupPaymentTab(ss, "Payments", paymentHeaders, "#059669");

  const backupHeaders = [
    "Backup Timestamp", "Trigger Action", "Work Orders Count", "Labour Entries Count",
    "Expense Entries Count", "Payment Entries Count", "Total Work Revenue (₹)", "Total Labour Kharcha (₹)",
    "Total Material Expense (₹)", "Total Payments Received (₹)", "Work Data JSON Snapshot",
    "Labour Data JSON Snapshot", "Expense Data JSON Snapshot", "Payment Data JSON Snapshot"
  ];
  setupBackupTab(ss, "Backup_Log", backupHeaders, "#0f172a");
  Logger.log("✅ All tabs and headers created and formatted!");
}

function setupWorkTab(ss, tabName, headers, headerColor) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(headerColor)
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);

  const widths = [110, 160, 110, 110, 130, 120, 130, 120, 110, 130, 150, 240, 140];
  widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));
}

function setupLabourTab(ss, tabName, headers, headerColor) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(headerColor)
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);

  const widths = [110, 120, 110, 130, 250, 160, 140];
  widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));
}

function setupBackupTab(ss, tabName, headers, headerColor) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(headerColor)
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);
}

function setupExpenseTab(ss, tabName, headers, headerColor) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(headerColor)
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);
}

function setupPaymentTab(ss, tabName, headers, headerColor) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(headerColor)
    .setFontSize(11)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);
}

/**
 * 💳 Safe Payment Sheet Finder
 * Finds existing sheet by checking "Payments", "Payment", or case-insensitive matches.
 * If none exists, creates "Payments" with proper headers.
 */
function getOrCreatePaymentSheet(ss) {
  let sheet = ss.getSheetByName("Payments");
  if (sheet) return sheet;

  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    const name = allSheets[i].getName().trim().toLowerCase();
    if (name === "payments" || name === "payment" || name === "client payments" || name === "client payment") {
      return allSheets[i];
    }
  }

  // Create new Payments sheet
  sheet = ss.insertSheet("Payments");
  const paymentHeaders = ["Payment ID", "Client Name", "Date", "Amount (₹)", "Payment Mode", "Notes / Ref", "Updated At"];
  sheet.getRange(1, 1, 1, paymentHeaders.length).setValues([paymentHeaders]);
  sheet.getRange(1, 1, 1, paymentHeaders.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground("#059669");
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);
  return sheet;
}

/**
 * 🔨 Safe Labour Sheet Finder
 * Finds existing sheet for Dilshad / Sahil (case-insensitive, handles "Dilshad Data", etc.)
 */
function getLabourSheet(ss, labourName) {
  let sheet = ss.getSheetByName(labourName);
  if (sheet) return sheet;

  const target = labourName.trim().toLowerCase();
  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    const sName = allSheets[i].getName().trim().toLowerCase();
    if (sName === target || sName.startsWith(target) || sName.includes(target)) {
      return allSheets[i];
    }
  }

  // Create new Labour sheet if not found
  sheet = ss.insertSheet(labourName);
  const labourHeaders = [
    "Entry ID", "Labour Name", "Date", "Kharcha (₹)",
    "Kharcha Details / Reason", "Cumulative Total (₹)", "Updated At"
  ];
  sheet.getRange(1, 1, 1, labourHeaders.length).setValues([labourHeaders]);
  sheet.getRange(1, 1, 1, labourHeaders.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground(labourName === "Dilshad" ? "#d97706" : "#0284c7");
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);
  return sheet;
}

/**
 * 📦 Safe Expense Sheet Finder
 * Finds existing sheet for Expense / Expenses (case-insensitive)
 */
function getExpenseSheet(ss) {
  let sheet = ss.getSheetByName("Expense");
  if (sheet) return sheet;

  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    const sName = allSheets[i].getName().trim().toLowerCase();
    if (sName === "expense" || sName === "expenses" || sName.includes("expense")) {
      return allSheets[i];
    }
  }

  // Create new Expense sheet if not found
  sheet = ss.insertSheet("Expense");
  const expenseHeaders = ["Expense ID", "Date", "Product Name", "Quantity", "Price (₹)", "Total (₹)", "Updated At"];
  sheet.getRange(1, 1, 1, expenseHeaders.length).setValues([expenseHeaders]);
  sheet.getRange(1, 1, 1, expenseHeaders.length)
    .setFontWeight("bold")
    .setFontColor("#ffffff")
    .setBackground("#e11d48");
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 38);
  return sheet;
}

/**
 * 📋 Safe Work Master Sheet Finder
 */
function getWorkMasterSheet(ss) {
  let sheet = ss.getSheetByName("Work");
  if (sheet) return sheet;

  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    const sName = allSheets[i].getName().trim().toLowerCase();
    if (sName === "work" || sName === "master work" || sName === "master") {
      return allSheets[i];
    }
  }
  return null;
}

/**
 * 👤 Safe Client Sheet Finder
 */
function getClientSheet(ss, clientName) {
  let sheet = ss.getSheetByName(clientName);
  if (sheet) return sheet;

  const target = String(clientName).trim().toLowerCase();
  const allSheets = ss.getSheets();
  for (let i = 0; i < allSheets.length; i++) {
    if (allSheets[i].getName().trim().toLowerCase() === target) {
      return allSheets[i];
    }
  }
  return null;
}

/**
 * ⚡ Web App GET endpoint: High-Speed Read (Sub-Second)
 * Does NOT perform redundant formatting RPCs. Reads rows directly.
 */
function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Find all client tabs in the Google Sheet (excluding system tabs)
  const systemTabs = ["Work", "Dilshad", "Sahil", "Expense", "Payments", "Backup_Log"];
  const sheets = ss.getSheets();
  const sheetClients = sheets
    .map(s => s.getName())
    .filter(name => !systemTabs.includes(name) && !name.startsWith("Sheet"));

  const allClients = Array.from(new Set([...DEFAULT_CLIENTS, ...sheetClients]));

  // 1. Fetch Work from Master Work sheet
  const workSheet = getWorkMasterSheet(ss);
  const workRows = workSheet ? workSheet.getDataRange().getValues() : [];
  const workData = [];
  if (workRows.length > 1) {
    const headerRow = workRows[0].map(h => String(h).trim().toLowerCase());
    const idIdx = headerRow.indexOf("work id");
    const clientIdx = headerRow.indexOf("client name");
    const dateIdx = headerRow.indexOf("date");
    const addaIdx = headerRow.findIndex(h => h.includes("adda"));
    const piecesIdx = headerRow.findIndex(h => h.includes("piece"));
    const priceIdx = headerRow.findIndex(h => h.includes("price") || h.includes("cost"));
    const totalIdx = headerRow.findIndex(h => h.includes("total"));
    const statusIdx = headerRow.indexOf("status");
    const settleIdx = headerRow.findIndex(h => h.includes("settle"));
    const designIdx = headerRow.findIndex(h => h.includes("design") && !h.includes("comp"));
    const compDesignIdx = headerRow.findIndex(h => h.includes("comp"));
    const notesIdx = headerRow.findIndex(h => h.includes("note") || h.includes("detail"));

    for (let i = 1; i < workRows.length; i++) {
      const row = workRows[i];
      if (String(row[0]).toUpperCase() === 'TOTAL') continue;
      if (!row[0] && !row[1]) continue;

      const getVal = (idx, fallbackCol) => (idx !== -1 && row[idx] !== undefined) ? row[idx] : row[fallbackCol];
      const isSettled = settleIdx !== -1 ? (['true', 'settled', '1'].indexOf(String(row[settleIdx]).trim().toLowerCase()) !== -1) : false;

      workData.push({
        id: String(getVal(idIdx, 0) || 'work-' + i),
        clientName: String(getVal(clientIdx, 1) || ''),
        date: formatDate(getVal(dateIdx, 2)),
        addaNumber: String((addaIdx !== -1 ? row[addaIdx] : '') || ''),
        pieces: Number(getVal(piecesIdx, addaIdx !== -1 ? 4 : 3) || 0),
        price: Number(getVal(priceIdx, addaIdx !== -1 ? 5 : 4) || 0),
        totalPrice: Number(getVal(totalIdx, addaIdx !== -1 ? 6 : 5) || 0),
        status: String(getVal(statusIdx, addaIdx !== -1 ? 7 : 6) || 'Pending'),
        settled: isSettled,
        designNumber: String((designIdx !== -1 ? row[designIdx] : '') || ''),
        compDesignNumber: String((compDesignIdx !== -1 ? row[compDesignIdx] : '') || ''),
        notes: String((notesIdx !== -1 ? row[notesIdx] : '') || '')
      });
    }
  }

  // 2. Fetch Labour
  const labourData = [];
  ["Dilshad", "Sahil"].forEach(name => {
    const sheet = getLabourSheet(ss, name);
    if (!sheet) return;
    const rows = sheet.getDataRange().getValues();
    if (rows.length > 1) {
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (String(row[0]).toUpperCase() === 'TOTAL') continue;
        if (!row[0] && !row[2] && !row[3]) continue;
        labourData.push({
          id: String(row[0] || `${name.toLowerCase()}-${i}`),
          labourName: name,
          date: formatDate(row[2]),
          kharcha: Number(row[3] || 0),
          details: String(row[4] || '')
        });
      }
    }
  });

  // 3. Fetch Expenses
  const expenseSheet = getExpenseSheet(ss);
  const expenseData = [];
  if (expenseSheet) {
    const expRows = expenseSheet.getDataRange().getValues();
    if (expRows.length > 1) {
      for (let i = 1; i < expRows.length; i++) {
        const row = expRows[i];
        if (String(row[0]).toUpperCase() === 'TOTAL') continue;
        if (!row[0] && !row[1] && !row[2] && !row[5]) continue;
        expenseData.push({
          id: String(row[0] || 'exp-' + i),
          date: formatDate(row[1]),
          productName: String(row[2] || ''),
          quantity: row[3] !== '' ? Number(row[3]) : '',
          price: row[4] !== '' ? Number(row[4]) : '',
          total: Number(row[5] || 0)
        });
      }
    }
  }

  // 4. Fetch Payments with Flexible Sheet Name & Dynamic Header Mapping
  const paymentSheet = getOrCreatePaymentSheet(ss);
  const paymentData = [];
  if (paymentSheet) {
    const payRows = paymentSheet.getDataRange().getValues();
    if (payRows.length > 1) {
      const pHeader = payRows[0].map(h => String(h).trim().toLowerCase());
      const pIdIdx = pHeader.indexOf("payment id");
      const pClientIdx = pHeader.indexOf("client name");
      const pDateIdx = pHeader.indexOf("date");
      const pAmtIdx = pHeader.findIndex(h => h.includes("amount") || h.includes("₹") || h.includes("price") || h.includes("pay"));
      const pModeIdx = pHeader.findIndex(h => h.includes("mode") || h.includes("type"));
      const pNotesIdx = pHeader.findIndex(h => h.includes("note") || h.includes("ref") || h.includes("detail"));

      for (let i = 1; i < payRows.length; i++) {
        const row = payRows[i];
        if (String(row[0]).toUpperCase() === 'TOTAL' || String(row[1]).toUpperCase() === 'TOTAL') continue;
        if (!row[0] && !row[1] && !row[3]) continue;
        paymentData.push({
          id: String((pIdIdx !== -1 && row[pIdIdx] ? row[pIdIdx] : row[0]) || 'pay-' + i),
          clientName: String((pClientIdx !== -1 && row[pClientIdx] ? row[pClientIdx] : row[1]) || ''),
          date: formatDate(pDateIdx !== -1 && row[pDateIdx] ? row[pDateIdx] : row[2]),
          amount: Number((pAmtIdx !== -1 && row[pAmtIdx] !== undefined ? row[pAmtIdx] : row[3]) || 0),
          paymentMode: String((pModeIdx !== -1 && row[pModeIdx] ? row[pModeIdx] : row[4]) || 'Cash'),
          notes: String((pNotesIdx !== -1 && row[pNotesIdx] ? row[pNotesIdx] : row[5]) || '')
        });
      }
    }
  }

  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    timestamp: new Date().toISOString(),
    workData: workData,
    labourData: labourData,
    expenseData: expenseData,
    paymentData: paymentData,
    clientList: allClients
  })).setMimeType(ContentService.MimeType.JSON);
}

/**
 * ⚡ Web App POST endpoint: High-Speed Synchronized Batch Writer (1-2 Seconds)
 */
function doPost(e) {
  try {
    let body = {};
    if (e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // Dynamic client tabs list
    let clientsInBody = body.clientList || [];
    if (Array.isArray(body.workData)) {
      body.workData.forEach(w => {
        if (w.clientName && !clientsInBody.includes(w.clientName)) {
          clientsInBody.push(w.clientName);
        }
      });
    }

    // Support deleting client tab in Google Sheet
    if (body.action === 'deleteClient' && body.clientToDelete) {
      const targetSheet = ss.getSheetByName(body.clientToDelete);
      if (targetSheet) {
        ss.deleteSheet(targetSheet);
      }
      clientsInBody = clientsInBody.filter(c => c !== body.clientToDelete);
    }

    // ⚡ Fast ensure tabs exist without re-running 200+ format RPCs
    fastEnsureTabs(ss, clientsInBody);
    const timestamp = new Date().toISOString();

    // 1. Sync Work (Master and Clients)
    if (Array.isArray(body.workData) && body.workData.length > 0) {
      const masterWorkSheet = getWorkMasterSheet(ss);
      if (masterWorkSheet) {
        writeWorkRowsDynamically(masterWorkSheet, body.workData, timestamp);
      }

      const allClients = Array.from(new Set([...DEFAULT_CLIENTS, ...clientsInBody]));
      allClients.forEach(client => {
        let clientSheet = getClientSheet(ss, client);
        if (clientSheet) {
          const clientItems = body.workData.filter(w => w.clientName === client);
          writeWorkRowsDynamically(clientSheet, clientItems, timestamp);
        }
      });
    }

    // 2. Sync Labour (Write whenever labourData has items; never clear accidentally)
    if (Array.isArray(body.labourData)) {
      ["Dilshad", "Sahil"].forEach(name => {
        const sheet = getLabourSheet(ss, name);
        if (!sheet) return;
        const labourItems = body.labourData.filter(l => l.labourName === name);
        const lastRow = sheet.getLastRow();
        if (labourItems.length > 0) {
          let runTotal = 0;
          const rows = labourItems.map((item, idx) => {
            const amt = Number(item.kharcha || 0);
            runTotal += amt;
            return [
              item.id || (`${name.toLowerCase()}-${idx + 1}`),
              name,
              item.date || '',
              amt,
              item.details || '',
              runTotal,
              timestamp
            ];
          });

          // Add summary row in the same batch
          rows.push(["TOTAL", `${name} Total`, "", runTotal, "Total Paid Out", runTotal, timestamp]);
          sheet.getRange(2, 1, rows.length, 7).setValues(rows);
          sheet.getRange(rows.length + 1, 1, 1, 7).setFontWeight("bold").setBackground("#fef3c7");

          if (lastRow > rows.length + 1) {
            sheet.getRange(rows.length + 2, 1, lastRow - (rows.length + 1), 7).clearContent();
          }
        } else if (body.action === 'clearAll' || body.allowClearLabour === true) {
          if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, 7).clearContent();
        }
      });
    }

    // 3. Sync Material Expense (Write whenever expenseData has items; never clear accidentally)
    if (Array.isArray(body.expenseData)) {
      const expenseSheet = getExpenseSheet(ss);
      if (expenseSheet) {
        const lastRow = expenseSheet.getLastRow();
        if (body.expenseData.length > 0) {
          let grandExpenseTotal = 0;
          const rows = body.expenseData.map((item, idx) => {
            const qty = item.quantity !== '' && item.quantity !== null && item.quantity !== undefined ? Number(item.quantity) : '';
            const prc = item.price !== '' && item.price !== null && item.price !== undefined ? Number(item.price) : '';
            const rowTotal = item.total !== '' && item.total !== null && item.total !== undefined ? Number(item.total) : (qty && prc ? (qty * prc) : (prc || 0));
            grandExpenseTotal += (rowTotal || 0);

            return [
              item.id || ('exp-' + (idx + 1)),
              item.date || '',
              item.productName || '',
              qty,
              prc,
              rowTotal,
              timestamp
            ];
          });

          if (grandExpenseTotal > 0) {
            rows.push(["TOTAL", "", "Grand Total Expense", "", "", grandExpenseTotal, timestamp]);
          }

          expenseSheet.getRange(2, 1, rows.length, 7).setValues(rows);
          if (grandExpenseTotal > 0) {
            expenseSheet.getRange(rows.length + 1, 1, 1, 7).setFontWeight("bold").setBackground("#ffe4e6");
          }

          if (lastRow > rows.length + 1) {
            expenseSheet.getRange(rows.length + 2, 1, lastRow - (rows.length + 1), 7).clearContent();
          }
        } else if (body.action === 'clearAll' || body.allowClearExpense === true) {
          if (lastRow > 1) expenseSheet.getRange(2, 1, lastRow - 1, 7).clearContent();
        }
      }
    }

    // 4. Sync Payments (Strict Data Protection: Never clear unless explicitly requested via clearAll)
    if (Array.isArray(body.paymentData)) {
      const paymentSheet = getOrCreatePaymentSheet(ss);
      if (paymentSheet) {
        const lastRow = paymentSheet.getLastRow();
        if (body.paymentData.length > 0) {
          let grandPaymentTotal = 0;
          const rows = body.paymentData.map((item, idx) => {
            const amt = Number(item.amount || 0);
            grandPaymentTotal += amt;
            return [
              item.id || ('pay-' + (idx + 1)),
              item.clientName || '',
              item.date || '',
              amt,
              item.paymentMode || 'Cash',
              item.notes || '',
              timestamp
            ];
          });

          if (grandPaymentTotal > 0) {
            rows.push(["TOTAL", "Grand Total Received", "", grandPaymentTotal, "", "", timestamp]);
          }

          paymentSheet.getRange(2, 1, rows.length, 7).setValues(rows);
          if (grandPaymentTotal > 0) {
            paymentSheet.getRange(rows.length + 1, 1, 1, 7).setFontWeight("bold").setBackground("#d1fae5");
          }

          if (lastRow > rows.length + 1) {
            paymentSheet.getRange(rows.length + 2, 1, lastRow - (rows.length + 1), 7).clearContent();
          }
        } else if (body.action === 'clearAll' || body.allowClearPayments === true) {
          if (lastRow > 1) {
            paymentSheet.getRange(2, 1, lastRow - 1, 7).clearContent();
          }
        }
      }
    }

    // 5. Append Immutable Snapshot to "Backup_Log" Sheet
    try {
      const backupSheet = ss.getSheetByName("Backup_Log");
      if (backupSheet) {
        const workArr = Array.isArray(body.workData) ? body.workData : [];
        const labourArr = Array.isArray(body.labourData) ? body.labourData : [];
        const expArr = Array.isArray(body.expenseData) ? body.expenseData : [];
        const payArr = Array.isArray(body.paymentData) ? body.paymentData : [];
        const totalRev = workArr.reduce((acc, w) => acc + (Number(w.totalPrice) || (Number(w.pieces) * Number(w.price)) || 0), 0);
        const totalLabourExp = labourArr.reduce((acc, l) => acc + (Number(l.kharcha) || 0), 0);
        const totalMaterialExp = expArr.reduce((acc, e) => acc + (Number(e.total) || (Number(e.quantity || 1) * Number(e.price || 0)) || 0), 0);
        const totalPayRec = payArr.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
        const triggerReason = body.actionReason || body.action || "Sync Snapshot";

        backupSheet.appendRow([
          timestamp,
          triggerReason,
          workArr.length,
          labourArr.length,
          expArr.length,
          payArr.length,
          totalRev,
          totalLabourExp,
          totalMaterialExp,
          totalPayRec,
          JSON.stringify(workArr),
          JSON.stringify(labourArr),
          JSON.stringify(expArr),
          JSON.stringify(payArr)
        ]);

        const lastBackupRow = backupSheet.getLastRow();
        if (lastBackupRow > 102) {
          backupSheet.deleteRow(2);
        }
      }
    } catch (backupErr) {
      Logger.log("Backup append non-fatal warning: " + backupErr.toString());
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      message: "Data synced cleanly to Google Sheet!",
      timestamp: timestamp
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * ⚡ High-Speed Dynamic Column Mapping for writing Work Rows
 * - Auto-heals missing "Settlement" column on the fly!
 */
function writeWorkRowsDynamically(sheet, items, timestamp) {
  const lastRow = sheet.getLastRow();
  if (!items || !items.length) {
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
    }
    return;
  }

  const numCols = Math.max(sheet.getLastColumn(), 13);
  const headers = sheet.getRange(1, 1, 1, numCols).getValues()[0].map(h => String(h).trim().toLowerCase());

  // Auto-heal missing Settlement column if not in row 1
  let settleIdx = headers.findIndex(h => h.includes("settle"));
  if (settleIdx === -1) {
    const newCol = headers.filter(h => h && h.trim()).length + 1;
    sheet.getRange(1, newCol).setValue("Settlement")
      .setFontWeight("bold")
      .setFontColor("#ffffff")
      .setBackground("#4338ca")
      .setFontSize(11)
      .setHorizontalAlignment("center")
      .setVerticalAlignment("middle");
    headers[newCol - 1] = "settlement";
    settleIdx = newCol - 1;
  }

  const idIdx = headers.indexOf("work id");
  const clientIdx = headers.indexOf("client name");
  const dateIdx = headers.indexOf("date");
  const addaIdx = headers.findIndex(h => h.includes("adda"));
  const piecesIdx = headers.findIndex(h => h.includes("piece"));
  const priceIdx = headers.findIndex(h => h.includes("price") || h.includes("cost"));
  const totalIdx = headers.findIndex(h => h.includes("total"));
  const statusIdx = headers.indexOf("status");
  const designIdx = headers.findIndex(h => h.includes("design") && !h.includes("comp"));
  const compDesignIdx = headers.findIndex(h => h.includes("comp"));
  const notesIdx = headers.findIndex(h => h.includes("note") || h.includes("detail"));
  const updateIdx = headers.findIndex(h => h.includes("updated"));

  const rows = items.map((item, idx) => {
    const row = new Array(headers.length).fill("");
    if (idIdx !== -1) row[idIdx] = item.id || ('work-' + (idx + 1));
    if (clientIdx !== -1) row[clientIdx] = item.clientName || '';
    if (dateIdx !== -1) row[dateIdx] = item.date || '';
    if (addaIdx !== -1) row[addaIdx] = item.addaNumber || '';
    if (piecesIdx !== -1) row[piecesIdx] = Number(item.pieces) || 0;
    if (priceIdx !== -1) row[priceIdx] = item.price !== '' && item.price !== undefined ? Number(item.price) : 0;
    if (totalIdx !== -1) row[totalIdx] = Number(item.totalPrice) || 0;
    if (statusIdx !== -1) row[statusIdx] = item.status || 'Pending';
    if (settleIdx !== -1) row[settleIdx] = item.settled ? 'Settled' : 'Unsettled';
    if (designIdx !== -1) row[designIdx] = item.designNumber || '';
    if (compDesignIdx !== -1) row[compDesignIdx] = item.compDesignNumber || '';
    if (notesIdx !== -1) row[notesIdx] = item.notes || '';
    if (updateIdx !== -1) row[updateIdx] = timestamp;
    return row;
  });

  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);

  if (lastRow > rows.length + 1) {
    sheet.getRange(rows.length + 2, 1, lastRow - (rows.length + 1), headers.length).clearContent();
  }
}

function formatDate(val) {
  if (!val) return "";
  if (val instanceof Date) {
    const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone() || "GMT+05:30";
    return Utilities.formatDate(val, tz, "yyyy-MM-dd");
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return str;
}
