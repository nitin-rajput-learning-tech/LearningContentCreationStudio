import { useState, useEffect } from 'preact/hooks';
import { BrandConfig } from '../../types/workflow';

export function BrandEditor({ onBack }: { onBack: () => void }) {
  const [brand, setBrand] = useState<BrandConfig>({
    workspaceName: 'My Corporate Workspace',
    primaryColor: '#8b5cf6',
    accentColor: '#a855f7',
    secondaryColor: '#94a3b8',
    headingColor: '#f8fafc',
    fontFamily: 'Outfit',
    footerText: 'Internal Training Use Only',
    logoDataUrl: '',
    backgroundColor: '#ffffff',
    logoAlignment: 'left',
    logoSize: 'medium',
    layout: 'standard'
  });

  useEffect(() => {
    chrome.storage.local.get(['brandConfig'], (result: { brandConfig?: BrandConfig }) => {
      if (result.brandConfig) {
        setBrand({ ...brand, ...result.brandConfig });
      }
    });
  }, []);

  const handleLogoUpload = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setBrand({ ...brand, logoDataUrl: event.target?.result as string });
      reader.readAsDataURL(file);
    }
  };

  const updateBrand = (key: keyof BrandConfig, value: any) => {
    setBrand({ ...brand, [key]: value });
  };

  const saveBrand = () => {
    chrome.storage.local.set({ brandConfig: brand }, () => {
      alert('Brand settings saved globally!');
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
        <button className="btn btn-secondary" onClick={onBack} style={{ marginRight: '16px' }}>&larr; Back</button>
        <h3 style={{ margin: 0 }}>Custom Branding Hub</h3>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '500px', overflowY: 'auto', padding: '20px' }}>
        
        <section>
          <h4 style={{ marginTop: 0, borderBottom: '1px solid #eee', paddingBottom: '8px' }}>Identity</h4>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Workspace Name</label>
            <input type="text" value={brand.workspaceName} onInput={(e: any) => updateBrand('workspaceName', e.target.value)} style={{ width: '100%', padding: '6px' }} />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Workspace Logo</label>
            <input type="file" accept="image/png, image/jpeg, image/svg+xml" onChange={handleLogoUpload} style={{ width: '100%', marginBottom: '8px' }} />
            
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '11px', color: '#666' }}>Alignment</label>
                <select value={brand.logoAlignment} onChange={(e: any) => updateBrand('logoAlignment', e.target.value)} style={{ width: '100%', padding: '4px' }}>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '11px', color: '#666' }}>Size</label>
                <select value={brand.logoSize} onChange={(e: any) => updateBrand('logoSize', e.target.value)} style={{ width: '100%', padding: '4px' }}>
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="large">Large</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h4 style={{ borderBottom: '1px solid #eee', paddingBottom: '8px' }}>Visual Design</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Primary Colour</label>
              <input type="color" value={brand.primaryColor} onInput={(e: any) => updateBrand('primaryColor', e.target.value)} style={{ width: '100%', height: '35px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Secondary Colour</label>
              <input type="color" value={brand.secondaryColor} onInput={(e: any) => updateBrand('secondaryColor', e.target.value)} style={{ width: '100%', height: '35px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Heading Colour</label>
              <input type="color" value={brand.headingColor} onInput={(e: any) => updateBrand('headingColor', e.target.value)} style={{ width: '100%', height: '35px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Typography</label>
                <select value={brand.fontFamily} onChange={(e: any) => updateBrand('fontFamily', e.target.value as BrandConfig['fontFamily'])} style={{ width: '100%', padding: '6px' }}>
                  <option value="Outfit">Outfit (Geometric)</option>
                  <option value="Roboto">Roboto (Clean)</option>
                  <option value="Georgia">Georgia (Classic Serif)</option>
                  <option value="Courier New">Courier New (Technical)</option>
                </select>
            </div>
          </div>
        </section>

        <section>
          <h4 style={{ borderBottom: '1px solid #eee', paddingBottom: '8px' }}>Export Defaults</h4>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Default Layout</label>
            <select value={brand.layout} onChange={(e: any) => updateBrand('layout', e.target.value)} style={{ width: '100%', padding: '6px' }}>
              <option value="standard">Standard (Stacked)</option>
              <option value="split">Split-Screen (Engaging)</option>
              <option value="compact">Compact (Dense)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '4px', fontSize: '13px' }}>Footer Text</label>
            <input type="text" value={brand.footerText} onInput={(e: any) => updateBrand('footerText', e.target.value)} style={{ width: '100%', padding: '6px' }} />
          </div>
        </section>

        <button className="btn" onClick={saveBrand} style={{ marginTop: '12px', padding: '12px' }}>Update Global Identity</button>
      </div>

      <h4 style={{ marginBottom: '8px' }}>Live Brand Preview</h4>
      <div style={{
         border: '1px solid #eee', borderRadius: '8px', padding: '20px',
         fontFamily: brand.fontFamily, backgroundColor: '#fcfcfc',
         textAlign: brand.logoAlignment as any
      }}>
         {brand.logoDataUrl && (
           <img 
             src={brand.logoDataUrl} 
             alt="Logo" 
             style={{ 
               maxHeight: brand.logoSize === 'small' ? '25px' : brand.logoSize === 'medium' ? '45px' : '70px',
               marginBottom: '16px' 
             }} 
           />
         )}
         <h2 style={{ color: brand.headingColor || brand.primaryColor, marginTop: 0, borderBottom: `2px solid ${brand.accentColor}` }}>
           {brand.workspaceName}
         </h2>
         <p style={{ color: brand.secondaryColor, fontSize: '14px' }}>
           Sample step: Follow the highlighted button to complete the process.
         </p>
         <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
           <button className="btn" style={{ backgroundColor: brand.primaryColor, flex: 1 }}>Primary Action</button>
           <button className="btn btn-secondary" style={{ flex: 1 }}>Secondary</button>
         </div>
         <div style={{ marginTop: '20px', fontSize: '10px', color: '#888', borderTop: '1px solid #eee', paddingTop: '8px', textAlign: 'center' }}>
           {brand.footerText}
         </div>
      </div>
    </div>
  );
}
