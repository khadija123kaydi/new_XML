/**
 * ============================================
 * VÉRIFICATION PUPPETEER
 * ============================================
 * 
 * Script pour vérifier si Puppeteer est installé et fonctionne
 */

console.log('🔍 Vérification de Puppeteer...\n');

// Vérifier si Puppeteer est installé
let puppeteer;
try {
  puppeteer = require('puppeteer');
  console.log('✅ Puppeteer est installé');
  console.log(`   Version: ${puppeteer._productName || 'inconnue'}\n`);
} catch (error) {
  console.error('❌ Puppeteer n\'est PAS installé !');
  console.error('   Erreur:', error.message);
  console.log('\n📦 Pour installer Puppeteer, exécutez:');
  console.log('   npm install puppeteer\n');
  process.exit(1);
}

// Tester le lancement de Puppeteer
async function testPuppeteer() {
  let browser;
  try {
    console.log('🚀 Test de lancement de Puppeteer...');
    
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    });
    
    console.log('✅ Puppeteer lancé avec succès!\n');
    
    console.log('📄 Test de génération PDF...');
    const page = await browser.newPage();
    
    await page.setContent(`
      <!DOCTYPE html>
      <html>
      <head><title>Test</title></head>
      <body>
        <h1 style="color: #667eea;">Test PDF</h1>
        <p>Si vous voyez ce message, Puppeteer fonctionne parfaitement!</p>
      </body>
      </html>
    `);
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true
    });
    
    console.log(`✅ PDF généré avec succès! (${pdf.length} octets)\n`);
    
    console.log('🎉 TOUT FONCTIONNE ! Vos exports PDF sont prêts à l\'emploi.\n');
    
  } catch (error) {
    console.error('\n❌ ERREUR lors du test Puppeteer:');
    console.error('   ', error.message);
    console.error('\n📋 Détails:', error.stack);
    
    console.log('\n💡 Solutions possibles:');
    console.log('   1. Réinstaller Puppeteer: npm install puppeteer --force');
    console.log('   2. Vérifier les dépendances système (Chromium)');
    console.log('   3. Sur Windows, essayer: npm install puppeteer --legacy-peer-deps\n');
    
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

testPuppeteer();
