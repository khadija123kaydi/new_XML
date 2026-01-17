<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  
  <xsl:param name="patientId"/>
  <xsl:param name="patientNom"/>
  <xsl:param name="patientPrenom"/>

  <xsl:template match="/">
    <html>
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Historique Médical - <xsl:value-of select="$patientPrenom"/> <xsl:value-of select="$patientNom"/></title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 40px 20px;
          }
          .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
          }
          .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            font-weight: 700;
          }
          .header p {
            font-size: 1.2em;
            opacity: 0.9;
          }
          .content {
            padding: 40px;
          }
          .patient-info {
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            padding: 25px;
            border-radius: 15px;
            margin-bottom: 30px;
          }
          .patient-info h2 {
            color: #667eea;
            font-size: 1.5em;
            margin-bottom: 15px;
          }
          .patient-info p {
            font-size: 1.1em;
            color: #555;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          thead {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          thead th {
            padding: 15px;
            text-align: left;
            font-weight: 700;
            font-size: 0.95em;
          }
          tbody tr {
            border-bottom: 1px solid #e0e0e0;
            transition: background 0.3s;
          }
          tbody tr:hover {
            background: #f8f9fa;
          }
          tbody td {
            padding: 15px;
            color: #333;
          }
          .status-badge {
            display: inline-block;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: 700;
            font-size: 0.85em;
          }
          .status-confirme { background: #d4edda; color: #155724; }
          .status-en_attente { background: #fff3cd; color: #856404; }
          .status-termine { background: #cce5ff; color: #004085; }
          .status-annule { background: #f8d7da; color: #721c24; }
          .no-data {
            text-align: center;
            padding: 60px 20px;
            color: #999;
            font-size: 1.2em;
          }
          .footer {
            background: #f8f9fa;
            padding: 30px 40px;
            text-align: center;
            color: #666;
            font-size: 0.9em;
          }
          .footer strong {
            color: #667eea;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📋 Historique Médical</h1>
            <p>Tous vos rendez-vous dentaires</p>
          </div>
          
          <div class="content">
            <div class="patient-info">
              <h2>🧑 Patient</h2>
              <p><strong>Nom :</strong> <xsl:value-of select="$patientPrenom"/> <xsl:text> </xsl:text> <xsl:value-of select="$patientNom"/></p>
              <p><strong>ID :</strong> <xsl:value-of select="$patientId"/></p>
            </div>
            
            <xsl:variable name="appointments" select="//appointment[patientId=$patientId]"/>
            
            <xsl:choose>
              <xsl:when test="count($appointments) > 0">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Heure</th>
                      <th>Médecin</th>
                      <th>Motif</th>
                      <th>Durée</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    <xsl:for-each select="$appointments">
                      <xsl:sort select="date" order="descending"/>
                      <tr>
                        <td><strong><xsl:value-of select="date"/></strong></td>
                        <td><xsl:value-of select="heure"/></td>
                        <td><xsl:value-of select="medecinNom"/></td>
                        <td><xsl:value-of select="motif"/></td>
                        <td><xsl:value-of select="duree"/> min</td>
                        <td>
                          <span>
                            <xsl:attribute name="class">
                              status-badge status-<xsl:value-of select="status"/>
                            </xsl:attribute>
                            <xsl:choose>
                              <xsl:when test="status='confirme'">✅ Confirmé</xsl:when>
                              <xsl:when test="status='en_attente'">⏳ En Attente</xsl:when>
                              <xsl:when test="status='termine'">✔️ Terminé</xsl:when>
                              <xsl:when test="status='annule'">❌ Annulé</xsl:when>
                              <xsl:otherwise><xsl:value-of select="status"/></xsl:otherwise>
                            </xsl:choose>
                          </span>
                        </td>
                      </tr>
                    </xsl:for-each>
                  </tbody>
                </table>
              </xsl:when>
              <xsl:otherwise>
                <div class="no-data">
                  <p>😴 Aucun rendez-vous dans l'historique</p>
                </div>
              </xsl:otherwise>
            </xsl:choose>
          </div>

          <div class="footer">
            <p><strong>Cabinet Dentaire</strong> - Système de Gestion</p>
            <p style="margin-top: 10px;">Document généré automatiquement</p>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
