import mammoth from "mammoth";
import stringSimilarity from "string-similarity";

export const id = "contentMatch";
export const label = "Content Match";

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s]/g, "")
    .trim();
}

export async function run(page, url, helpers, documentPath) {
  const { record, screenshot } = helpers;
  const results = [];

  // -----------------------------
  // TC_CM_001 Document Uploaded
  // -----------------------------
  if (!documentPath) {
    results.push(
      record(
        "TC_CM_001",
        "Document Uploaded",
        "fail",
        "No DOCX file uploaded"
      )
    );

    return results;
  }

  results.push(
    record(
      "TC_CM_001",
      "Document Uploaded",
      "pass"
    )
  );

  try {
    // -----------------------------
    // Extract DOCX text
    // -----------------------------
    const docResult = await mammoth.extractRawText({
      path: documentPath,
    });

    const expectedText = normalize(docResult.value);

    if (!expectedText) {
      results.push(
        record(
          "TC_CM_002",
          "DOCX Text Extracted",
          "fail",
          "Document contains no readable text"
        )
      );

      return results;
    }

    results.push(
      record(
        "TC_CM_002",
        "DOCX Text Extracted",
        "pass"
      )
    );

    // -----------------------------
    // Open Website
    // -----------------------------
    await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    // -----------------------------
    // Extract Website Text
    // -----------------------------
    const websiteText = normalize(
      await page.evaluate(() => {
        return document.body.innerText || "";
      })
    );

    if (!websiteText) {
      results.push(
        record(
          "TC_CM_003",
          "Website Content Extracted",
          "fail",
          "Website contains no readable text",
          await screenshot(page, "TC_CM_003")
        )
      );

      return results;
    }

    results.push(
      record(
        "TC_CM_003",
        "Website Content Extracted",
        "pass"
      )
    );

    // -----------------------------
    // Compare Content
    // -----------------------------
    const similarity =
      stringSimilarity.compareTwoStrings(
        expectedText,
        websiteText
      );

    const percentage = Math.round(
      similarity * 100
    );

    results.push(
      record(
        "TC_CM_004",
        "Content Match Score",
        percentage >= 80 ? "pass" : "fail",
        `${percentage}% match`
      )
    );

    // -----------------------------
    // Heading Check
    // -----------------------------
    const firstLine =
      expectedText.split("\n")[0]?.trim();

    if (
      firstLine &&
      websiteText.includes(firstLine)
    ) {
      results.push(
        record(
          "TC_CM_005",
          "Expected Heading Exists",
          "pass"
        )
      );
    } else {
      results.push(
        record(
          "TC_CM_005",
          "Expected Heading Exists",
          "fail",
          "Expected heading not found",
          await screenshot(page, "TC_CM_005")
        )
      );
    }
  } catch (err) {
    results.push(
      record(
        "TC_CM_ERROR",
        "Content Match Suite",
        "fail",
        err.message
      )
    );
  }

  return results;
}