<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes" doctype-system="about:legacy-compat"/>
  
  <!-- Clé pour grouper par jour -->
  <xsl:key name="appointments-by-day" match="appointment" use="substring(dateHeure, 1, 10)"/>
  
  <!-- Template principal -->
  <xsl:template match="/">
    <html lang="fr">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Calendrier des Rendez-vous</title>
        <style>
          /* Reset */
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 30px 20px;
          }
          
          .container {
            max-width: 1400px;
            margin: 0 auto;
          }
          
          /* Header */
          .page-header {
            background: white;
            padding: 50px;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            text-align: center;
            margin-bottom: 40px;
          }
          
          .page-header h1 {
            font-size: 3rem;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            font-weight: 800;
            margin-bottom: 15px;
          }
          
          .page-header .subtitle {
            font-size: 1.2rem;
            color: #6b7280;
          }
          
          /* Day Section */
          .day-section {
            background: white;
            border-radius: 20px;
            padding: 30px;
            margin-bottom: 30px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
            transition: transform 0.3s, box-shadow 0.3s;
          }
          
          .day-section:hover {
            transform: translateY(-5px);
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
          }
          
          .day-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px 30px;
            border-radius: 15px;
            margin-bottom: 25px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 15px;
          }
          
          .day-date {
            font-size: 1.8rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          
          .day-count {
            background: rgba(255, 255, 255, 0.2);
            padding: 8px 16px;
            border-radius: 25px;
            font-size: 1rem;
            font-weight: 600;
          }
          
          /* Cards Grid */
          .appointments-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
            gap: 25px;
          }
          
          /* Appointment Card */
          .appointment-card {
            background: linear-gradient(135deg, #f9fafb 0%, #ffffff 100%);
            border-radius: 16px;
            padding: 25px;
            border: 2px solid transparent;
            transition: all 0.3s;
            position: relative;
            overflow: hidden;
          }
          
          .appointment-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 5px;
            height: 100%;
            transition: width 0.3s;
          }
          
          .appointment-card:hover {
            transform: translateY(-5px) scale(1.02);
            box-shadow: 0 15px 40px rgba(0, 0, 0, 0.15);
          }
          
          .appointment-card:hover::before {
            width: 100%;
            opacity: 0.05;
          }
          
          /* Status colors for card border */
          .card-confirme {
            border-color: #10b981;
          }
          
          .card-confirme::before {
            background: #10b981;
          }
          
          .card-en_attente {
            border-color: #f59e0b;
          }
          
          .card-en_attente::before {
            background: #f59e0b;
          }
          
          .card-annule {
            border-color: #ef4444;
          }
          
          .card-annule::before {
            background: #ef4444;
          }
          
          .card-termine {
            border-color: #6b7280;
          }
          
          .card-termine::before {
            background: #6b7280;
          }
          
          /* Time Badge */
          .time-badge {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 20px;
            border-radius: 12px;
            font-size: 1.5rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 20px;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
          }
          
          /* Info Row */
          .info-row {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 15px;
            padding: 12px;
            background: white;
            border-radius: 10px;
            transition: background 0.2s;
          }
          
          .info-row:hover {
            background: #f3f4f6;
          }
          
          .icon {
            font-size: 1.5rem;
            flex-shrink: 0;
          }
          
          .info-content {
            flex: 1;
          }
          
          .info-label {
            font-size: 0.75rem;
            color: #9ca3af;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
          }
          
          .info-value {
            font-size: 1rem;
            color: #1f2937;
            font-weight: 600;
          }
          
          /* Motif */
          .motif-box {
            background: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 15px;
            border-radius: 8px;
            margin: 15px 0;
          }
          
          .motif-box .label {
            font-size: 0.75rem;
            color: #92400e;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 5px;
            font-weight: 600;
          }
          
          .motif-box .text {
            color: #78350f;
            font-size: 0.95rem;
            line-height: 1.5;
          }
          
          /* Status Badge */
          .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 18px;
            border-radius: 25px;
            font-size: 0.9rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 15px;
          }
          
          .status-confirme {
            background: #d1fae5;
            color: #065f46;
          }
          
          .status-en_attente {
            background: #fef3c7;
            color: #92400e;
          }
          
          .status-annule {
            background: #fee2e2;
            color: #991b1b;
          }
          
          .status-termine {
            background: #e5e7eb;
            color: #374151;
          }
          
          /* Duration Badge */
          .duration-badge {
            background: #dbeafe;
            color: #1e40af;
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 0.85rem;
            font-weight: 600;
            display: inline-block;
          }
          
          /* Footer */
          .page-footer {
            background: white;
            padding: 30px;
            border-radius: 20px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
            text-align: center;
            margin-top: 40px;
            color: #6b7280;
          }
          
          .page-footer strong {
            color: #374151;
          }
          
          /* Responsive */
          @media (max-width: 768px) {
            .page-header h1 {
              font-size: 2rem;
            }
            
            .appointments-grid {
              grid-template-columns: 1fr;
            }
            
            .day-header {
              flex-direction: column;
              text-align: center;
            }
            
            .day-date {
              font-size: 1.5rem;
            }
          }
          
          /* Print styles */
          @media print {
            body {
              background: white;
              padding: 0;
            }
            
            .appointment-card:hover {
              transform: none;
              box-shadow: none;
            }
            
            .day-section:hover {
              transform: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <!-- Page Header -->
          <div class="page-header">
            <h1>📅 Calendrier des Rendez-vous</h1>
            <p class="subtitle">Vue organisée par jour</p>
          </div>
          
          <!-- Day Sections -->
          <xsl:for-each select="appointments/appointment[generate-id() = generate-id(key('appointments-by-day', substring(dateHeure, 1, 10))[1])]">
            <xsl:sort select="dateHeure" order="ascending"/>
            
            <xsl:variable name="current-day" select="substring(dateHeure, 1, 10)"/>
            
            <div class="day-section">
              <!-- Day Header -->
              <div class="day-header">
                <div class="day-date">
                  📆 <xsl:value-of select="$current-day"/>
                </div>
                <div class="day-count">
                  <xsl:value-of select="count(key('appointments-by-day', $current-day))"/>
                  <xsl:text> rendez-vous</xsl:text>
                </div>
              </div>
              
              <!-- Appointments Grid -->
              <div class="appointments-grid">
                <xsl:for-each select="key('appointments-by-day', $current-day)">
                  <xsl:sort select="dateHeure" order="ascending"/>
                  
                  <xsl:variable name="status-class">
                    <xsl:choose>
                      <xsl:when test="status='confirme'">card-confirme</xsl:when>
                      <xsl:when test="status='en_attente'">card-en_attente</xsl:when>
                      <xsl:when test="status='annule'">card-annule</xsl:when>
                      <xsl:when test="status='termine'">card-termine</xsl:when>
                    </xsl:choose>
                  </xsl:variable>
                  
                  <div class="appointment-card {$status-class}">
                    <!-- Time -->
                    <div class="time-badge">
                      🕐 <xsl:value-of select="substring(dateHeure, 12, 5)"/>
                    </div>
                    
                    <!-- Patient -->
                    <div class="info-row">
                      <span class="icon">👤</span>
                      <div class="info-content">
                        <div class="info-label">Patient</div>
                        <div class="info-value">
                          <xsl:value-of select="patientId"/>
                        </div>
                      </div>
                    </div>
                    
                    <!-- Médecin -->
                    <div class="info-row">
                      <span class="icon">👨‍⚕️</span>
                      <div class="info-content">
                        <div class="info-label">Médecin</div>
                        <div class="info-value">
                          <xsl:value-of select="medecinId"/>
                        </div>
                      </div>
                    </div>
                    
                    <!-- Durée -->
                    <div class="info-row">
                      <span class="icon">⏱️</span>
                      <div class="info-content">
                        <div class="info-label">Durée</div>
                        <div class="info-value">
                          <span class="duration-badge">
                            <xsl:value-of select="duree"/> minutes
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <!-- Motif -->
                    <xsl:if test="motif">
                      <div class="motif-box">
                        <div class="label">💬 Motif</div>
                        <div class="text">
                          <xsl:value-of select="motif"/>
                        </div>
                      </div>
                    </xsl:if>
                    
                    <!-- Status -->
                    <xsl:choose>
                      <xsl:when test="status='confirme'">
                        <span class="status-badge status-confirme">
                          ✓ Confirmé
                        </span>
                      </xsl:when>
                      <xsl:when test="status='en_attente'">
                        <span class="status-badge status-en_attente">
                          ⏳ En attente
                        </span>
                      </xsl:when>
                      <xsl:when test="status='annule'">
                        <span class="status-badge status-annule">
                          ✗ Annulé
                        </span>
                      </xsl:when>
                      <xsl:when test="status='termine'">
                        <span class="status-badge status-termine">
                          ✔ Terminé
                        </span>
                      </xsl:when>
                    </xsl:choose>
                  </div>
                </xsl:for-each>
              </div>
            </div>
          </xsl:for-each>
          
          <!-- Footer -->
          <div class="page-footer">
            <p>
              <strong>Document généré le :</strong>
              <xsl:text> </xsl:text>
              <xsl:value-of select="substring(string(current-dateTime()), 1, 10)"/>
              <xsl:text> à </xsl:text>
              <xsl:value-of select="substring(string(current-dateTime()), 12, 8)"/>
            </p>
            <p style="margin-top: 10px; font-size: 0.9rem;">
              Système de Gestion des Rendez-vous Médicaux 🏥
            </p>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
