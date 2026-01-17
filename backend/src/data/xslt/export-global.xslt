<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  
  <xsl:param name="filterStatus"/>
  <xsl:param name="filterDateDebut"/>
  <xsl:param name="filterDateFin"/>
  <xsl:param name="exportUser"/>
  <xsl:param name="locale" select="'fr'"/>

  <!-- Variables de traduction selon la locale -->
  <xsl:variable name="exportTitle">
    <xsl:choose>
      <xsl:when test="$locale='ar'">📊 تصدير شامل للمواعيد</xsl:when>
      <xsl:when test="$locale='en'">📊 Global Appointments Export</xsl:when>
      <xsl:otherwise>📊 Export Global des Rendez-vous</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="exportSubtitle">
    <xsl:choose>
      <xsl:when test="$locale='ar'">قائمة كاملة باستشارات العيادة</xsl:when>
      <xsl:when test="$locale='en'">Complete list of clinic consultations</xsl:when>
      <xsl:otherwise>Liste complète des consultations du cabinet</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="exportedBy">
    <xsl:choose>
      <xsl:when test="$locale='ar'">تم التصدير بواسطة:</xsl:when>
      <xsl:when test="$locale='en'">Exported by:</xsl:when>
      <xsl:otherwise>Exporté par :</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="filterStatusLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">فلتر الحالة:</xsl:when>
      <xsl:when test="$locale='en'">Status filter:</xsl:when>
      <xsl:otherwise>Filtre statut :</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="periodLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">الفترة:</xsl:when>
      <xsl:when test="$locale='en'">Period:</xsl:when>
      <xsl:otherwise>Période :</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="fromLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">من</xsl:when>
      <xsl:when test="$locale='en'">from</xsl:when>
      <xsl:otherwise>du</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="toLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">إلى</xsl:when>
      <xsl:when test="$locale='en'">to</xsl:when>
      <xsl:otherwise>au</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="totalLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">العدد الإجمالي:</xsl:when>
      <xsl:when test="$locale='en'">Total number:</xsl:when>
      <xsl:otherwise>Nombre total :</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="confirmedLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">✅ مؤكد</xsl:when>
      <xsl:when test="$locale='en'">✅ Confirmed</xsl:when>
      <xsl:otherwise>✅ Confirmés</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="pendingLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">⏳ قيد الانتظار</xsl:when>
      <xsl:when test="$locale='en'">⏳ Pending</xsl:when>
      <xsl:otherwise>⏳ En Attente</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="completedLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">✔️ مكتمل</xsl:when>
      <xsl:when test="$locale='en'">✔️ Completed</xsl:when>
      <xsl:otherwise>✔️ Terminés</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="cancelledLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">❌ ملغي</xsl:when>
      <xsl:when test="$locale='en'">❌ Cancelled</xsl:when>
      <xsl:otherwise>❌ Annulés</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="idLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">المعرف</xsl:when>
      <xsl:when test="$locale='en'">ID</xsl:when>
      <xsl:otherwise>ID</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="dateLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">التاريخ</xsl:when>
      <xsl:when test="$locale='en'">Date</xsl:when>
      <xsl:otherwise>Date</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="timeLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">الوقت</xsl:when>
      <xsl:when test="$locale='en'">Time</xsl:when>
      <xsl:otherwise>Heure</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="patientLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">المريض</xsl:when>
      <xsl:when test="$locale='en'">Patient</xsl:when>
      <xsl:otherwise>Patient</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="doctorLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">الطبيب</xsl:when>
      <xsl:when test="$locale='en'">Doctor</xsl:when>
      <xsl:otherwise>Médecin</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="reasonLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">السبب</xsl:when>
      <xsl:when test="$locale='en'">Reason</xsl:when>
      <xsl:otherwise>Motif</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="durationLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">المدة</xsl:when>
      <xsl:when test="$locale='en'">Duration</xsl:when>
      <xsl:otherwise>Durée</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="statusLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">الحالة</xsl:when>
      <xsl:when test="$locale='en'">Status</xsl:when>
      <xsl:otherwise>Statut</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="noDataLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">😴 لم يتم العثور على مواعيد</xsl:when>
      <xsl:when test="$locale='en'">😴 No appointments found</xsl:when>
      <xsl:otherwise>😴 Aucun rendez-vous trouvé</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="clinicLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">عيادة الأسنان</xsl:when>
      <xsl:when test="$locale='en'">Dental Clinic</xsl:when>
      <xsl:otherwise>Cabinet Dentaire</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="systemLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">نظام الإدارة</xsl:when>
      <xsl:when test="$locale='en'">Management System</xsl:when>
      <xsl:otherwise>Système de Gestion</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="autoGeneratedLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">تم إنشاء المستند تلقائياً</xsl:when>
      <xsl:when test="$locale='en'">Automatically generated document</xsl:when>
      <xsl:otherwise>Document généré automatiquement</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="statusConfirmedLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">✅ مؤكد</xsl:when>
      <xsl:when test="$locale='en'">✅ Confirmed</xsl:when>
      <xsl:otherwise>✅ Confirmé</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="statusPendingLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">⏳ قيد الانتظار</xsl:when>
      <xsl:when test="$locale='en'">⏳ Pending</xsl:when>
      <xsl:otherwise>⏳ En Attente</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="statusCompletedLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">✔️ مكتمل</xsl:when>
      <xsl:when test="$locale='en'">✔️ Completed</xsl:when>
      <xsl:otherwise>✔️ Terminé</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="statusCancelledLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">❌ ملغي</xsl:when>
      <xsl:when test="$locale='en'">❌ Cancelled</xsl:when>
      <xsl:otherwise>❌ Annulé</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>
  
  <xsl:variable name="minLabel">
    <xsl:choose>
      <xsl:when test="$locale='ar'">دقيقة</xsl:when>
      <xsl:when test="$locale='en'">min</xsl:when>
      <xsl:otherwise>min</xsl:otherwise>
    </xsl:choose>
  </xsl:variable>

  <xsl:template match="/">
    <html>
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title><xsl:value-of select="$exportTitle"/></title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 40px 20px;
            direction: <xsl:if test="$locale='ar'">rtl</xsl:if><xsl:if test="$locale!='ar'">ltr</xsl:if>;
          }
          .container {
            max-width: 1400px;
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
          .export-info {
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            padding: 20px 30px;
            border-radius: 15px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 20px;
          }
          .export-info-left {
            font-size: 1.1em;
            color: #555;
            flex: 1;
            min-width: 300px;
          }
          .export-info-right {
            text-align: <xsl:if test="$locale='ar'">left</xsl:if><xsl:if test="$locale!='ar'">right</xsl:if>;
            color: #667eea;
            font-weight: 700;
          }
          .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
          }
          .stat-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            border-radius: 15px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
          }
          .stat-card .number {
            font-size: 3em;
            font-weight: 700;
            margin-bottom: 8px;
          }
          .stat-card .label {
            font-size: 1em;
            opacity: 0.95;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
          }
          thead {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          thead th {
            padding: 18px 15px;
            text-align: <xsl:if test="$locale='ar'">right</xsl:if><xsl:if test="$locale!='ar'">left</xsl:if>;
            font-weight: 700;
            font-size: 0.95em;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          tbody tr {
            border-bottom: 1px solid #e0e0e0;
            transition: background 0.3s;
          }
          tbody tr:hover {
            background: #f8f9fa;
          }
          tbody tr:nth-child(even) {
            background: #fafafa;
          }
          tbody tr:nth-child(even):hover {
            background: #f0f0f0;
          }
          tbody td {
            padding: 15px;
            color: #333;
            font-size: 0.9em;
            text-align: <xsl:if test="$locale='ar'">right</xsl:if><xsl:if test="$locale!='ar'">left</xsl:if>;
          }
          .status-badge {
            display: inline-block;
            padding: 6px 18px;
            border-radius: 20px;
            font-weight: 700;
            font-size: 0.85em;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .status-confirme { background: #d4edda; color: #155724; }
          .status-en_attente { background: #fff3cd; color: #856404; }
          .status-termine { background: #cce5ff; color: #004085; }
          .status-annule { background: #f8d7da; color: #721c24; }
          .no-data {
            text-align: center;
            padding: 80px 20px;
            color: #999;
            font-size: 1.3em;
          }
          .no-data p {
            margin: 10px 0;
          }
          .footer {
            background: #f8f9fa;
            padding: 30px 40px;
            text-align: center;
            color: #666;
            font-size: 0.9em;
            border-top: 2px solid #e0e0e0;
          }
          .footer strong {
            color: #667eea;
            font-size: 1.1em;
          }
          @media print {
            body { background: white; padding: 0; }
            .container { box-shadow: none; border-radius: 0; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1><xsl:value-of select="$exportTitle"/></h1>
            <p><xsl:value-of select="$exportSubtitle"/></p>
          </div>
          
          <div class="content">
            <div class="export-info">
              <div class="export-info-left">
                <p><strong><xsl:value-of select="$exportedBy"/></strong> <xsl:value-of select="$exportUser"/></p>
                <xsl:if test="$filterStatus != ''">
                  <p><strong><xsl:value-of select="$filterStatusLabel"/></strong> <xsl:value-of select="$filterStatus"/></p>
                </xsl:if>
                <xsl:if test="$filterDateDebut != '' and $filterDateFin != ''">
                  <xsl:choose>
                    <xsl:when test="$filterDateDebut = $filterDateFin">
                      <p><strong><xsl:value-of select="$dateLabel"/>:</strong> <xsl:value-of select="$filterDateDebut"/></p>
                    </xsl:when>
                    <xsl:otherwise>
                      <p><strong><xsl:value-of select="$periodLabel"/></strong> <xsl:value-of select="$fromLabel"/> <xsl:value-of select="$filterDateDebut"/> <xsl:value-of select="$toLabel"/> <xsl:value-of select="$filterDateFin"/></p>
                    </xsl:otherwise>
                  </xsl:choose>
                </xsl:if>
              </div>
              <div class="export-info-right">
                <p><xsl:value-of select="$totalLabel"/></p>
                <p style="font-size: 2.5em; margin-top: 5px;"><xsl:value-of select="count(//appointment)"/></p>
              </div>
            </div>
            
            <!-- Statistiques -->
            <div class="stats">
              <div class="stat-card">
                <div class="number"><xsl:value-of select="count(//appointment[status='confirme'])"/></div>
                <div class="label"><xsl:value-of select="$confirmedLabel"/></div>
              </div>
              <div class="stat-card">
                <div class="number"><xsl:value-of select="count(//appointment[status='en_attente'])"/></div>
                <div class="label"><xsl:value-of select="$pendingLabel"/></div>
              </div>
              <div class="stat-card">
                <div class="number"><xsl:value-of select="count(//appointment[status='termine'])"/></div>
                <div class="label"><xsl:value-of select="$completedLabel"/></div>
              </div>
              <div class="stat-card">
                <div class="number"><xsl:value-of select="count(//appointment[status='annule'])"/></div>
                <div class="label"><xsl:value-of select="$cancelledLabel"/></div>
              </div>
            </div>
            
            <!-- Tableau des rendez-vous -->
            <xsl:choose>
              <xsl:when test="count(//appointment) > 0">
                <table>
                  <thead>
                    <tr>
                      <th><xsl:value-of select="$idLabel"/></th>
                      <th><xsl:value-of select="$dateLabel"/></th>
                      <th><xsl:value-of select="$timeLabel"/></th>
                      <th><xsl:value-of select="$patientLabel"/></th>
                      <th><xsl:value-of select="$doctorLabel"/></th>
                      <th><xsl:value-of select="$reasonLabel"/></th>
                      <th><xsl:value-of select="$durationLabel"/></th>
                      <th><xsl:value-of select="$statusLabel"/></th>
                    </tr>
                  </thead>
                  <tbody>
                    <xsl:for-each select="//appointment">
                      <xsl:sort select="date" order="descending"/>
                      <xsl:sort select="heure" order="descending"/>
                      <tr>
                        <td><strong><xsl:value-of select="id"/></strong></td>
                        <td><xsl:value-of select="date"/></td>
                        <td><xsl:value-of select="heure"/></td>
                        <td><strong><xsl:value-of select="patientPrenom"/> <xsl:text> </xsl:text> <xsl:value-of select="patientNom"/></strong></td>
                        <td><xsl:value-of select="medecinNom"/></td>
                        <td><xsl:value-of select="motif"/></td>
                        <td><xsl:value-of select="duree"/> <xsl:text> </xsl:text><xsl:value-of select="$minLabel"/></td>
                        <td>
                          <span>
                            <xsl:attribute name="class">
                              status-badge status-<xsl:value-of select="status"/>
                            </xsl:attribute>
                            <xsl:choose>
                              <xsl:when test="status='confirme'"><xsl:value-of select="$statusConfirmedLabel"/></xsl:when>
                              <xsl:when test="status='en_attente'"><xsl:value-of select="$statusPendingLabel"/></xsl:when>
                              <xsl:when test="status='termine'"><xsl:value-of select="$statusCompletedLabel"/></xsl:when>
                              <xsl:when test="status='annule'"><xsl:value-of select="$statusCancelledLabel"/></xsl:when>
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
                  <p><xsl:value-of select="$noDataLabel"/></p>
                </div>
              </xsl:otherwise>
            </xsl:choose>
          </div>

          <div class="footer">
            <p><strong><xsl:value-of select="$clinicLabel"/></strong> - <xsl:value-of select="$systemLabel"/></p>
            <p style="margin-top: 10px;"><xsl:value-of select="$autoGeneratedLabel"/></p>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
