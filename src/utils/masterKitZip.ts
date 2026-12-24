import { unzipSync, zipSync, type Zippable } from 'fflate';

export interface MasterZipProgress {
  step: number;
  total: number;
  label: string;
}

const ROOT = 'Fluff_Master_Kit_Completo_2026';

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`No se pudo descargar ${url} (HTTP ${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * Builds the complete organized Fluff_Master_Kit_Completo_2026.zip entirely
 * inside the browser from verified CDN files (<= 12 MB each), avoiding GitHub
 * single-file size limits while delivering 1-click organized folders.
 */
export async function downloadMasterKitZip(
  onProgress?: (progress: MasterZipProgress) => void
): Promise<number> {
  const total = 9;
  const report = (step: number, label: string) => onProgress?.({ step, total, label });

  const entries: Zippable = {};
  const addBinary = (relPath: string, data: Uint8Array) => {
    entries[`${ROOT}/${relPath}`] = [data, { level: 0 }];
  };
  const addText = (relPath: string, data: Uint8Array) => {
    entries[`${ROOT}/${relPath}`] = [data, { level: 6 }];
  };

  report(1, 'Descargando manuales y guías de promoción...');
  const manualsZip = unzipSync(await fetchBytes('/kits/Manuales_y_Promocion_Fluff_2026.zip'));
  for (const [name, data] of Object.entries(manualsZip)) {
    if (!name.endsWith('/')) addText(name, data);
  }

  report(2, 'Descargando libro Amazon KDP Español...');
  addBinary(
    '01_Amazon_KDP_Libros_y_Portadas/01_Edicion_Espanol/KDP_Libro_Espanol_Fluff_28p_Bleed.pdf',
    await fetchBytes('/kits/KDP_Libro_Espanol_Fluff_28p_Bleed.pdf')
  );

  report(3, 'Descargando libro Amazon KDP Inglés...');
  addBinary(
    '01_Amazon_KDP_Libros_y_Portadas/02_English_Edition/KDP_Book_English_Fluff_28p_Bleed.pdf',
    await fetchBytes('/kits/KDP_Book_English_Fluff_28p_Bleed.pdf')
  );

  report(4, 'Descargando libro Amazon KDP Portugués...');
  addBinary(
    '01_Amazon_KDP_Libros_y_Portadas/03_Edicao_Portugues_Brasil/KDP_Livro_Portugues_Fluff_28p_Bleed.pdf',
    await fetchBytes('/kits/KDP_Livro_Portugues_Fluff_28p_Bleed.pdf')
  );

  report(5, 'Descargando portadas Tapa Blanda KDP + Kindle 300 DPI...');
  const coversZip = unzipSync(await fetchBytes('/kits/Portadas_KDP_Kindle_y_Tiendas_Fluff.zip'));
  const coverMap: Array<[string, string[]]> = [
    [
      'Portadas_TapaBlanda_KDP_PDF/KDP_Portada_TapaBlanda_Espanol_17.32x8.75.pdf',
      ['01_Amazon_KDP_Libros_y_Portadas/01_Edicion_Espanol/KDP_Portada_TapaBlanda_Espanol_17.32x8.75.pdf'],
    ],
    [
      'Portadas_TapaBlanda_KDP_PDF/KDP_Cover_Paperback_English_17.32x8.75.pdf',
      ['01_Amazon_KDP_Libros_y_Portadas/02_English_Edition/KDP_Cover_Paperback_English_17.32x8.75.pdf'],
    ],
    [
      'Portadas_TapaBlanda_KDP_PDF/KDP_Capa_Brochura_Portugues_17.32x8.75.pdf',
      ['01_Amazon_KDP_Libros_y_Portadas/03_Edicao_Portugues_Brasil/KDP_Capa_Brochura_Portugues_17.32x8.75.pdf'],
    ],
    [
      'Portadas_Kindle_y_Tiendas_JPG_300DPI/Portada_Kindle_Tiendas_Espanol_300DPI.jpg',
      [
        '01_Amazon_KDP_Libros_y_Portadas/01_Edicion_Espanol/Portada_Kindle_Tiendas_Espanol_300DPI.jpg',
        '02_Payhip_y_Estante_Store/Portada_Tienda_Espanol_300DPI.jpg',
      ],
    ],
    [
      'Portadas_Kindle_y_Tiendas_JPG_300DPI/Cover_Kindle_Stores_English_300DPI.jpg',
      [
        '01_Amazon_KDP_Libros_y_Portadas/02_English_Edition/Cover_Kindle_Stores_English_300DPI.jpg',
        '02_Payhip_y_Estante_Store/Portada_Tienda_English_300DPI.jpg',
        '03_Teachers_Pay_Teachers_Aula/TpT_Product_Cover_Square_300DPI.jpg',
      ],
    ],
    [
      'Portadas_Kindle_y_Tiendas_JPG_300DPI/Capa_Kindle_Lojas_Portugues_300DPI.jpg',
      [
        '01_Amazon_KDP_Libros_y_Portadas/03_Edicao_Portugues_Brasil/Capa_Kindle_Lojas_Portugues_300DPI.jpg',
        '02_Payhip_y_Estante_Store/Portada_Tienda_Portugues_300DPI.jpg',
      ],
    ],
  ];
  for (const [srcName, targets] of coverMap) {
    const bytes = coversZip[srcName];
    if (bytes) {
      for (const target of targets) addBinary(target, bytes);
    }
  }

  report(6, 'Descargando paquete Payhip y Estante.store...');
  const payhipZipBytes = await fetchBytes('/kits/Kit_Digital_Payhip_Estante_Fluff_ES_PT_EN.zip');
  addBinary('02_Payhip_y_Estante_Store/Kit_Digital_Payhip_Estante_Fluff_ES_PT_EN.zip', payhipZipBytes);
  const payhipFiles = unzipSync(payhipZipBytes);
  for (const [name, data] of Object.entries(payhipFiles)) {
    if (!name.endsWith('/')) {
      const base = name.split('/').pop() || name;
      addBinary(`02_Payhip_y_Estante_Store/Archivos_Sueltos_Para_Estante_Store/${base}`, data);
    }
  }

  report(7, 'Descargando pack Aula Teachers Pay Teachers...');
  addBinary(
    '03_Teachers_Pay_Teachers_Aula/TpT_Classroom_Edition_Fluff_EN_Pack.pdf',
    await fetchBytes('/kits/TpT_Classroom_Edition_Fluff_EN_Pack.pdf')
  );

  report(8, 'Descargando ilustraciones 300 DPI + Fluff original + 5 QRs...');
  const artZip = unzipSync(await fetchBytes('/kits/Ilustraciones_300DPI_2550x2550_Fluff.zip'));
  for (const [name, data] of Object.entries(artZip)) {
    if (!name.endsWith('/')) {
      addBinary(`04_Ilustraciones_300DPI_y_Codigos_QR/${name}`, data);
    }
  }

  report(9, 'Empaquetando tu ZIP maestro organizado...');
  const masterBytes = zipSync(entries);
  const fileCount = Object.keys(entries).length;

  const blob = new Blob([masterBytes as BlobPart], { type: 'application/zip' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `${ROOT}.zip`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30_000);

  return fileCount;
}
