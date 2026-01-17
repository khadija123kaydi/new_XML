/**
 * ============================================
 * ROUTES - UPLOAD DE FICHIERS
 * ============================================
 * 
 * Route pour uploader les avatars des utilisateurs
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const colors = require('colors');

// Créer le dossier uploads s'il n'existe pas
const uploadsDir = path.join(__dirname, '../public/uploads/avatars');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log(colors.green('✅ Dossier uploads/avatars créé'));
}

/**
 * POST /api/upload/avatar
 * Upload d'un avatar utilisateur (base64)
 */
router.post('/avatar', async (req, res) => {
  try {
    const { avatar, userId } = req.body;

    if (!avatar || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Avatar et userId requis'
      });
    }

    // Vérifier si c'est une image base64
    if (!avatar.startsWith('data:image/')) {
      return res.status(400).json({
        success: false,
        message: 'Format d\'image invalide'
      });
    }

    // Extraire le type d'image et les données
    const matches = avatar.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({
        success: false,
        message: 'Format base64 invalide'
      });
    }

    const imageType = matches[1]; // png, jpeg, etc.
    const imageData = matches[2];
    const buffer = Buffer.from(imageData, 'base64');

    // Vérifier la taille (max 5MB)
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'L\'image ne doit pas dépasser 5MB'
      });
    }

    // Générer un nom de fichier unique
    const timestamp = Date.now();
    const filename = `${userId}-${timestamp}.${imageType}`;
    const filepath = path.join(uploadsDir, filename);

    // Sauvegarder le fichier
    fs.writeFileSync(filepath, buffer);

    console.log(colors.green(`✅ Avatar uploadé: ${filename}`));

    // Retourner le chemin de l'avatar
    const avatarUrl = `/uploads/avatars/${filename}`;

    res.status(200).json({
      success: true,
      message: 'Avatar uploadé avec succès',
      data: {
        filename: filename,
        path: avatarUrl,
        size: buffer.length
      }
    });

  } catch (error) {
    console.error(colors.red('❌ Erreur lors de l\'upload de l\'avatar:'), error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'upload de l\'avatar',
      error: error.message
    });
  }
});

/**
 * DELETE /api/upload/avatar/:filename
 * Supprimer un avatar
 */
router.delete('/avatar/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(uploadsDir, filename);

    // Vérifier si le fichier existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Fichier non trouvé'
      });
    }

    // Supprimer le fichier
    fs.unlinkSync(filePath);

    console.log(colors.green(`✅ Avatar supprimé: ${filename}`));

    res.status(200).json({
      success: true,
      message: 'Avatar supprimé avec succès'
    });

  } catch (error) {
    console.error(colors.red('❌ Erreur lors de la suppression de l\'avatar:'), error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'avatar',
      error: error.message
    });
  }
});

module.exports = router;
