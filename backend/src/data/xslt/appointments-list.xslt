<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes" doctype-system="about:legacy-compat"/>
  
  <!-- Template principal -->
  <xsl:template match="/">
    <html lang="fr">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Liste des Rendez-vous Médicaux</title>
        <style>
          /* Reset et base */
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 20px;
            min-height: 100vh;
          }
          
          .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            overflow: hidden;
          }
          
          /* Header */
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
          }
          
          .header h1 {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
          }
          
          .header .subtitle {
            font-size: 1.1rem;
            opacity: 0.9;
          }
          
          /* Stats */
          .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px 40px;
            background: #f9fafb;
            border-bottom: 2px solid #e5e7eb;
          }
          
          .stat-card {
            background: white;
            padding: 20px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.07);
            text-align: center;
            transition: transform 0.2s;
          }
          
          .stat-card:hover {
            transform: translateY(-4px);
          }
          
          .stat-card .number {
            font-size: 2.5rem;
            font-weight: 700;
            color: #667eea;
            display: block;
          }
          
          .stat-card .label {
            font-size: 0.9rem;
            color: #6b7280;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 5px;
          }
          
          /* Table */
          .table-container {
            padding: 40px;
            overflow-x: auto;
          }
          
          table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            font-size: 0.95rem;
          }
          
          thead {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          
          thead th {
            padding: 18px 16px;
            text-align: left;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            font-size: 0.85rem;
          }
          
          thead th:first-child {
            border-top-left-radius: 12px;
          }
          
          thead th:last-child {
            border-top-right-radius: 12px;
          }
          
          tbody tr {
            background: white;
            transition: all 0.2s;
            border-bottom: 1px solid #e5e7eb;
          }
          
          tbody tr:hover {
            background: #f9fafb;
            transform: scale(1.01);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
          }
          
          tbody tr:last-child {
            border-bottom: none;
          }
          
          tbody td {
            padding: 16px;
          }
          
          /* Status badges */
          .badge {
            display: inline-block;
            padding: 6px 14px;
            border-radius: 20px;
            font-size: 0.8rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            white-space: nowrap;
          }
          
          .badge-confirme {
            background: #d1fae5;
            color: #065f46;
          }
          
          .badge-en_attente {
            background: #fef3c7;
            color: #92400e;
          }
          
          .badge-annule {
            background: #fee2e2;
            color: #991b1b;
          }
          
          .badge-termine {
            background: #e5e7eb;
            color: #374151;
          }
          
          /* DateTime formatting */
          .datetime {
            font-weight: 600;
            color: #374151;
          }
          
          .date {
            display: block;
            font-size: 0.95rem;
          }
          
          .time {
            display: block;
            font-size: 0.85rem;
            color: #6b7280;
            margin-top: 2px;
          }
          
          .duration {
            color: #6b7280;
            font-size: 0.9rem;
          }
          
          .motif {
            color: #4b5563;
            max-width: 300px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          /* Footer */
          .footer {
            background: #f9fafb;
            padding: 30px 40px;
            text-align: center;
            color: #6b7280;
            font-size: 0.9rem;
            border-top: 2px solid #e5e7eb;
          }
          
          .footer strong {
            color: #374151;
          }
          
          /* Print styles */
          @media print {
            body {
              background: white;
              padding: 0;
            }
            
            .container {
              box-shadow: none;
              border-radius: 0;
            }
            
            tbody tr:hover {
              background: white;
              transform: none;
              box-shadow: none;
            }
            
            .stat-card:hover {
              transform: none;
            }
          }
          
          /* Responsive */
          @media (max-width: 768px) {
            .header h1 {
              font-size: 1.8rem;
            }
            
            .table-container {
              padding: 20px;
            }
            
            table {
              font-size: 0.85rem;
            }
            
            thead th, tbody td {
              padding: 12px 8px;
            }
            
            .motif {
              max-width: 150px;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <!-- Header -->
          <div class="header">
            <h1>📋 Rendez-vous Médicaux</h1>
            <p class="subtitle">Liste complète des rendez-vous</p>
          </div>
          
          <!-- Statistics -->
          <div class="stats">
            <div class="stat-card">
              <span class="number">
                <xsl:value-of select="count(appointments/appointment)"/>
              </span>
              <span class="label">Total RDV</span>
            </div>
            <div class="stat-card">
              <span class="number">
                <xsl:value-of select="count(appointments/appointment[status='confirme'])"/>
              </span>
              <span class="label">Confirmés</span>
            </div>
            <div class="stat-card">
              <span class="number">
                <xsl:value-of select="count(appointments/appointment[status='en_attente'])"/>
              </span>
              <span class="label">En attente</span>
            </div>
            <div class="stat-card">
              <span class="number">
                <xsl:value-of select="count(appointments/appointment[status='annule'])"/>
              </span>
              <span class="label">Annulés</span>
            </div>
          </div>
          
          <!-- Table -->
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date et Heure</th>
                  <th>Patient</th>
                  <th>Médecin</th>
                  <th>Motif</th>
                  <th>Durée</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                <!-- Tri par date croissante -->
                <xsl:for-each select="appointments/appointment">
                  <xsl:sort select="dateHeure" order="ascending"/>
                  <tr>
                    <!-- Date et Heure -->
                    <td class="datetime">
                      <span class="date">
                        <xsl:value-of select="substring(dateHeure, 1, 10)"/>
                      </span>
                      <span class="time">
                        <xsl:value-of select="substring(dateHeure, 12, 5)"/>
                      </span>
                    </td>
                    
                    <!-- Patient -->
                    <td>
                      <xsl:value-of select="patientId"/>
                    </td>
                    
                    <!-- Médecin -->
                    <td>
                      <xsl:value-of select="medecinId"/>
                    </td>
                    
                    <!-- Motif -->
                    <td class="motif">
                      <xsl:choose>
                        <xsl:when test="motif">
                          <xsl:value-of select="motif"/>
                        </xsl:when>
                        <xsl:otherwise>
                          <span style="color: #9ca3af; font-style: italic;">Non spécifié</span>
                        </xsl:otherwise>
                      </xsl:choose>
                    </td>
                    
                    <!-- Durée -->
                    <td class="duration">
                      <xsl:value-of select="duree"/> min
                    </td>
                    
                    <!-- Statut -->
                    <td>
                      <xsl:choose>
                        <xsl:when test="status='confirme'">
                          <span class="badge badge-confirme">✓ Confirmé</span>
                        </xsl:when>
                        <xsl:when test="status='en_attente'">
                          <span class="badge badge-en_attente">⏳ En attente</span>
                        </xsl:when>
                        <xsl:when test="status='annule'">
                          <span class="badge badge-annule">✗ Annulé</span>
                        </xsl:when>
                        <xsl:when test="status='termine'">
                          <span class="badge badge-termine">✔ Terminé</span>
                        </xsl:when>
                      </xsl:choose>
                    </td>
                  </tr>
                </xsl:for-each>
              </tbody>
            </table>
          </div>
          
          <!-- Footer -->
          <div class="footer">
            <p>
              <strong>Document généré le :</strong>
              <xsl:text> </xsl:text>
              <xsl:value-of select="substring(string(current-dateTime()), 1, 10)"/>
              <xsl:text> à </xsl:text>
              <xsl:value-of select="substring(string(current-dateTime()), 12, 8)"/>
            </p>
            <p style="margin-top: 10px; color: #9ca3af;">
              Système de Gestion des Rendez-vous Médicaux | Confidentiel
            </p>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
