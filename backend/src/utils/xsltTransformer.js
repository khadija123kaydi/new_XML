/**
 * ============================================
 * UTILITAIRE - TRANSFORMATION XSLT
 * ============================================
 * 
 * Classe pour transformer XML en HTML/PDF via XSLT
 * 
 * @module utils/xsltTransformer
 */

const fs = require('fs').promises;
const fsSync = require('fs');
const path = require('path');
const { DOMParser, XMLSerializer } = require('xmldom');
// const xslt = require('xslt-processor'); // DÉSACTIVÉ - Utiliser exportService.js à la place
const puppeteer = require('puppeteer');
const colors = require('colors');

/**
 * Classe XSLTTransformer (Singleton)
 * Gère les transformations XSLT et génération PDF
 */
class XSLTTransformer {
  static instance = null;
  
  /**
   * Constructeur privé (Singleton)
   */
  constructor() {
    if (XSLTTransformer.instance) {
      return XSLTTransformer.instance;
    }
    
    XSLTTransformer.instance = this;
    console.log(colors.cyan('🔄 XSLTTransformer initialisé (Singleton)'));
  }
  
  /**
   * Récupère l'instance unique (Singleton)
   * 
   * @returns {XSLTTransformer}
   */
  static getInstance() {
    if (!XSLTTransformer.instance) {
      XSLTTransformer.instance = new XSLTTransformer();
    }
    return XSLTTransformer.instance;
  }
  
  /**
   * Transforme un fichier XML avec un fichier XSLT
   * 
   * @param {string} xmlPath - Chemin vers le fichier XML
   * @param {string} xsltPath - Chemin vers le fichier XSLT
   * @returns {Promise<string>} - HTML généré
   * 
   * @example
   * const html = await transformer.transform('./data.xml', './template.xslt');
   */
  async transform(xmlPath, xsltPath) {
    try {
      console.log(colors.blue(`🔄 Transformation XSLT:`));
      console.log(colors.gray(`   XML: ${xmlPath}`));
      console.log(colors.gray(`   XSLT: ${xsltPath}`));
      
      // Vérifier que les fichiers existent
      if (!fsSync.existsSync(xmlPath)) {
        throw new Error(`Fichier XML non trouvé: ${xmlPath}`);
      }
      
      if (!fsSync.existsSync(xsltPath)) {
        throw new Error(`Fichier XSLT non trouvé: ${xsltPath}`);
      }
      
      // Lire les fichiers
      const xmlContent = await fs.readFile(xmlPath, 'utf8');
      const xsltContent = await fs.readFile(xsltPath, 'utf8');
      
      // Transformer
      const html = await this.transformFromString(xmlContent, xsltContent);
      
      console.log(colors.green(`✅ Transformation réussie (${html.length} caractères)`));
      
      return html;
      
    } catch (error) {
      console.error(colors.red(`❌ Erreur transformation: ${error.message}`));
      throw new Error(`Erreur lors de la transformation XSLT: ${error.message}`);
    }
  }
  
  /**
   * Transforme une chaîne XML avec un XSLT
   * 
   * @param {string} xmlString - Contenu XML en string
   * @param {string} xsltPath - Chemin vers le fichier XSLT OU contenu XSLT en string
   * @returns {Promise<string>} - HTML généré
   * 
   * @example
   * const html = await transformer.transformFromString(xmlData, './template.xslt');
   */
  async transformFromString(xmlString, xsltPath) {
    try {
      // Charger le XSLT (fichier ou string)
      let xsltContent;
      if (fsSync.existsSync(xsltPath)) {
        xsltContent = await fs.readFile(xsltPath, 'utf8');
      } else {
        xsltContent = xsltPath; // Assume it's already XSLT content
      }
      
      // Parser XML et XSLT
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
      const xsltDoc = parser.parseFromString(xsltContent, 'text/xml');
      
      // Vérifier les erreurs de parsing
      const xmlErrors = xmlDoc.getElementsByTagName('parsererror');
      if (xmlErrors.length > 0) {
        throw new Error('Erreur de parsing XML: ' + xmlErrors[0].textContent);
      }
      
      const xsltErrors = xsltDoc.getElementsByTagName('parsererror');
      if (xsltErrors.length > 0) {
        throw new Error('Erreur de parsing XSLT: ' + xsltErrors[0].textContent);
      }
      
      // Créer le processeur XSLT
      // DÉSACTIVÉ - Cette méthode n'est plus utilisée, voir exportService.js
      throw new Error('XSLT Transformer désactivé. Utilisez exportService.js à la place.');
      
      // const xsltProcessor = new xslt.XsltProcessor();
      // xsltProcessor.importStylesheet(xsltDoc);
      // const resultDoc = xsltProcessor.transformToDocument(xmlDoc);
      
      // Sérialiser en string
      const serializer = new XMLSerializer();
      const html = serializer.serializeToString(resultDoc);
      
      return html;
      
    } catch (error) {
      console.error(colors.red(`❌ Erreur transformFromString: ${error.message}`));
      throw new Error(`Erreur lors de la transformation: ${error.message}`);
    }
  }
  
  /**
   * Transforme XML en PDF via HTML
   * 
   * @param {string} xmlPath - Chemin vers le fichier XML
   * @param {string} xsltPath - Chemin vers le fichier XSLT
   * @param {string} outputPath - Chemin de sortie pour le PDF
   * @returns {Promise<string>} - Chemin du PDF généré
   * 
   * @example
   * const pdfPath = await transformer.transformToPDF(
   *   './data.xml',
   *   './template.xslt',
   *   './output.pdf'
   * );
   */
  async transformToPDF(xmlPath, xsltPath, outputPath) {
    let browser = null;
    
    try {
      console.log(colors.blue(`📄 Génération PDF:`));
      console.log(colors.gray(`   XML: ${xmlPath}`));
      console.log(colors.gray(`   XSLT: ${xsltPath}`));
      console.log(colors.gray(`   Output: ${outputPath}`));
      
      // 1. Transformer XML → HTML
      const html = await this.transform(xmlPath, xsltPath);
      
      // 2. Créer le dossier de sortie si nécessaire
      const outputDir = path.dirname(outputPath);
      if (!fsSync.existsSync(outputDir)) {
        await fs.mkdir(outputDir, { recursive: true });
      }
      
      // 3. Lancer Puppeteer
      console.log(colors.blue('🌐 Lancement de Puppeteer...'));
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      
      // 4. Charger le HTML
      await page.setContent(html, {
        waitUntil: 'networkidle0'
      });
      
      // 5. Générer le PDF
      console.log(colors.blue('📄 Génération du PDF...'));
      await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px'
        }
      });
      
      await browser.close();
      browser = null;
      
      console.log(colors.green(`✅ PDF généré: ${outputPath}`));
      
      return outputPath;
      
    } catch (error) {
      console.error(colors.red(`❌ Erreur génération PDF: ${error.message}`));
      
      // Fermer le navigateur en cas d'erreur
      if (browser) {
        await browser.close();
      }
      
      throw new Error(`Erreur lors de la génération du PDF: ${error.message}`);
    }
  }
  
  /**
   * Transforme XML en buffer PDF (pour téléchargement direct)
   * 
   * @param {string} xmlPath - Chemin vers le fichier XML
   * @param {string} xsltPath - Chemin vers le fichier XSLT
   * @returns {Promise<Buffer>} - Buffer du PDF
   * 
   * @example
   * const pdfBuffer = await transformer.transformToBuffer('./data.xml', './template.xslt');
   * res.send(pdfBuffer);
   */
  async transformToBuffer(xmlPath, xsltPath) {
    let browser = null;
    
    try {
      console.log(colors.blue(`📄 Génération PDF Buffer:`));
      console.log(colors.gray(`   XML: ${xmlPath}`));
      console.log(colors.gray(`   XSLT: ${xsltPath}`));
      
      // 1. Transformer XML → HTML
      const html = await this.transform(xmlPath, xsltPath);
      
      // 2. Lancer Puppeteer
      console.log(colors.blue('🌐 Lancement de Puppeteer...'));
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      
      // 3. Charger le HTML
      await page.setContent(html, {
        waitUntil: 'networkidle0'
      });
      
      // 4. Générer le PDF en buffer
      console.log(colors.blue('📄 Génération du PDF buffer...'));
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px'
        }
      });
      
      await browser.close();
      browser = null;
      
      console.log(colors.green(`✅ PDF buffer généré (${pdfBuffer.length} bytes)`));
      
      return pdfBuffer;
      
    } catch (error) {
      console.error(colors.red(`❌ Erreur génération PDF buffer: ${error.message}`));
      
      // Fermer le navigateur en cas d'erreur
      if (browser) {
        await browser.close();
      }
      
      throw new Error(`Erreur lors de la génération du PDF: ${error.message}`);
    }
  }
  
  /**
   * Transforme une chaîne XML en buffer PDF
   * 
   * @param {string} xmlString - Contenu XML
   * @param {string} xsltPath - Chemin vers le fichier XSLT
   * @returns {Promise<Buffer>} - Buffer du PDF
   */
  async transformStringToBuffer(xmlString, xsltPath) {
    let browser = null;
    
    try {
      console.log(colors.blue(`📄 Génération PDF Buffer depuis XML string`));
      
      // 1. Transformer XML → HTML
      const html = await this.transformFromString(xmlString, xsltPath);
      
      // 2. Lancer Puppeteer
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      
      // 3. Charger le HTML
      await page.setContent(html, {
        waitUntil: 'networkidle0'
      });
      
      // 4. Générer le PDF en buffer
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px'
        }
      });
      
      await browser.close();
      browser = null;
      
      console.log(colors.green(`✅ PDF buffer généré (${pdfBuffer.length} bytes)`));
      
      return pdfBuffer;
      
    } catch (error) {
      console.error(colors.red(`❌ Erreur génération PDF buffer: ${error.message}`));
      
      if (browser) {
        await browser.close();
      }
      
      throw new Error(`Erreur lors de la génération du PDF: ${error.message}`);
    }
  }
}

// Export singleton
module.exports = XSLTTransformer;
