/**
 * Script de test pour les exports
 * Exécuter avec: node test-export.js
 */

const exportService = require('./src/services/exportService');
const fs = require('fs').promises;

async function testExport() {
  try {
    console.log('🧪 Test 1: Export reçu HTML...');
    const recuHtml = await exportService.exportRecuRdv('#b693-478', 'html');
    await fs.writeFile('./test-recu.html', recuHtml);
    console.log('✅ test-recu.html créé');
    
    console.log('\n🧪 Test 2: Export reçu PDF...');
    try {
      const recuPdf = await exportService.exportRecuRdv('#b693-478', 'pdf');
      await fs.writeFile('./test-recu.pdf', recuPdf);
      console.log('✅ test-recu.pdf créé');
    } catch (pdfError) {
      console.error('❌ PDF échoué:', pdfError.message);
      console.log('ℹ️ Le HTML fonctionne, mais Puppeteer a un problème.');
    }
    
    console.log('\n🧪 Test 3: Export historique HTML...');
    const historiqueHtml = await exportService.exportHistoriquePatient(
      'user_001',
      { nom: 'Test', prenom: 'Patient' },
      'html'
    );
    await fs.writeFile('./test-historique.html', historiqueHtml);
    console.log('✅ test-historique.html créé');
    
    console.log('\n✅ Tests terminés! Vérifiez les fichiers .html générés.');
    
  } catch (error) {
    console.error('❌ Erreur test:', error);
    console.error('Stack:', error.stack);
  }
}

testExport();
