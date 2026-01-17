<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/appointments">
    <html>
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Reçu de Rendez-vous</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 40px 20px;
          }
          .container {
            max-width: 800px;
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
            font-size: 1.1em;
            opacity: 0.9;
          }
          .content {
            padding: 40px;
          }
          .section {
            margin-bottom: 30px;
          }
          .section-title {
            color: #667eea;
            font-size: 1.3em;
            font-weight: 700;
            margin-bottom: 15px;
            border-bottom: 3px solid #667eea;
            padding-bottom: 10px;
          }
          .info-row {
            display: flex;
            padding: 15px 0;
            border-bottom: 1px solid #f0f0f0;
          }
          .info-row:last-child {
            border-bottom: none;
          }
          .info-label {
            font-weight: 600;
            color: #555;
            width: 200px;
            flex-shrink: 0;
          }
          .info-value {
            color: #333;
            flex: 1;
            font-weight: 500;
          }
          .status-badge {
            display: inline-block;
            padding: 8px 20px;
            border-radius: 25px;
            font-weight: 700;
            font-size: 0.9em;
          }
          .status-confirme { background: #d4edda; color: #155724; }
          .status-en_attente { background: #fff3cd; color: #856404; }
          .status-termine { background: #cce5ff; color: #004085; }
          .status-annule { background: #f8d7da; color: #721c24; }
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
            <h1>🦷 Reçu de Rendez-vous</h1>
            <p>Cabinet Dentaire</p>
          </div>
          
          <div class="content">
            <xsl:for-each select="appointment">
              <!-- Informations Patient -->
              <div class="section">
                <div class="section-title">Informations Patient</div>
                <div class="info-row">
                  <div class="info-label">Nom Complet :</div>
                  <div class="info-value">
                    <xsl:value-of select="patientPrenom"/> <xsl:text> </xsl:text> <xsl:value-of select="patientNom"/>
                  </div>
                </div>
                <div class="info-row">
                  <div class="info-label">ID Patient :</div>
                  <div class="info-value"><xsl:value-of select="patientId"/></div>
                </div>
              </div>

              <!-- Informations Rendez-vous -->
              <div class="section">
                <div class="section-title">Détails du Rendez-vous</div>
                <div class="info-row">
                  <div class="info-label">Numéro RDV :</div>
                  <div class="info-value"><strong><xsl:value-of select="id"/></strong></div>
                </div>
                <div class="info-row">
                  <div class="info-label">Date :</div>
                  <div class="info-value"><xsl:value-of select="date"/></div>
                </div>
                <div class="info-row">
                  <div class="info-label">Heure :</div>
                  <div class="info-value"><xsl:value-of select="heure"/></div>
                </div>
                <div class="info-row">
                  <div class="info-label">Durée :</div>
                  <div class="info-value"><xsl:value-of select="duree"/> minutes</div>
                </div>
                <div class="info-row">
                  <div class="info-label">Médecin :</div>
                  <div class="info-value"><xsl:value-of select="medecinNom"/></div>
                </div>
                <div class="info-row">
                  <div class="info-label">Motif :</div>
                  <div class="info-value"><xsl:value-of select="motif"/></div>
                </div>
                <xsl:if test="notes">
                  <div class="info-row">
                    <div class="info-label">Notes :</div>
                    <div class="info-value"><xsl:value-of select="notes"/></div>
                  </div>
                </xsl:if>
                <div class="info-row">
                  <div class="info-label">Statut :</div>
                  <div class="info-value">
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
                  </div>
                </div>
              </div>
            </xsl:for-each>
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
