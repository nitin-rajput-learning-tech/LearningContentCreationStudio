import JSZip from 'jszip';
import { Workflow, BrandConfig } from '../../types/workflow';
import { generateHtmlExport } from './html';

export async function generateScormExport(workflow: Workflow, brand: BrandConfig, options: any = {}): Promise<Blob> {
  const zip = new JSZip();

  // 1. Generate HTML Content
  let htmlContent = generateHtmlExport(workflow, brand, options);
  
  // 2. Inject SCORM completion logic
  // The quiz engine in html.ts handles LMSSetValue
  const scormInitScript = `
    <script src="scormdriver.js"></script>
  </body>`;
  
  htmlContent = htmlContent.replace('</body>', scormInitScript);
  zip.file('index.html', htmlContent);

  // 3. Include Minimal SCORM Driver
  const scormDriverJs = `
    var api = null;
    function findAPI(win) {
        var findAPITries = 0;
        while ((win.API == null) && (win.parent != null) && (win.parent != win)) {
            findAPITries++;
            if (findAPITries > 7) return null;
            win = win.parent;
        }
        return win.API;
    }
    window.initScorm = function() {
        api = findAPI(window);
        if (api) {
            api.LMSInitialize("");
            api.LMSSetValue("cmi.core.lesson_status", "incomplete");
            api.LMSCommit("");
        }
    };
    window.completeScorm = function(score) {
        if (api) {
            api.LMSSetValue("cmi.core.lesson_status", "completed");
            if (score !== undefined) {
               api.LMSSetValue("cmi.core.score.raw", score.toString());
            }
            api.LMSCommit("");
            api.LMSFinish("");
        }
    };
    window.addEventListener('load', window.initScorm);
  `;
  zip.file('scormdriver.js', scormDriverJs);

  // 4. Generate imsmanifest.xml
  const masteryScore = options.masteryScore ? `<adlcp:masteryscore>${options.masteryScore}</adlcp:masteryscore>` : '';
  const xmlTitle = workflow.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  
  const manifestXml = `<?xml version="1.0" standalone="no" ?>
<manifest identifier="${workflow.id.substring(0,8)}" version="1.0"
          xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="org_1">
    <organization identifier="org_1">
      <title>${xmlTitle}</title>
      <item identifier="item_1" identifierref="res_1">
        <title>${xmlTitle}</title>
        ${masteryScore}
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res_1" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html" />
      <file href="scormdriver.js" />
    </resource>
  </resources>
</manifest>`;

  zip.file('imsmanifest.xml', manifestXml);

  return await zip.generateAsync({ type: 'blob' });
}
