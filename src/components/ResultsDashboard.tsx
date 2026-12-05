"use client";

import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info,
  BarChart3,
  FileText,
  Shield,
  Layout,
} from "lucide-react";

interface ResultsDashboardProps {
  result: {
    url: string;
    scanned_at: string;
    overall_score: number;
    sections: Array<{
      section: string;
      issues: Array<{
        id: string;
        title: string;
        description: string;
        severity: string;
        status: string;
        recommendation: string;
        details?: string;
      }>;
      score: number;
      summary: string;
    }>;
  };
}

const sectionIcons: Record<string, any> = {
  technical: Shield,
  onpage: FileText,
  content: BarChart3,
  architecture: Layout,
};

const severityConfig: Record<string, { color: string; icon: any; label: string }> = {
  critical: { color: "bg-red-100 text-red-800 border-red-200", icon: XCircle, label: "Критическая" },
  warning: { color: "bg-amber-100 text-amber-800 border-amber-200", icon: AlertTriangle, label: "Предупреждение" },
  info: { color: "bg-blue-100 text-blue-800 border-blue-200", icon: Info, label: "Информация" },
  pass: { color: "bg-green-100 text-green-800 border-green-200", icon: CheckCircle, label: "Пройдено" },
};

export default function ResultsDashboard({ result }: ResultsDashboardProps) {
  const getScoreClass = (score: number) => {
    if (score >= 80) return "score-good";
    if (score >= 50) return "score-warning";
    return "score-critical";
  };

  const getSectionName = (section: string) => {
    const names: Record<string, string> = {
      technical: "Технический фундамент",
      onpage: "On-Page оптимизация",
      content: "Контент и E-E-A-T",
      architecture: "Архитектура и перелинковка",
    };
    return names[section] || section;
  };

  // Deduplicate issues by id — keep first occurrence
  const deduplicatedSections = result.sections.map((section) => {
    const seen = new Set<string>();
    const uniqueIssues = section.issues.filter((issue) => {
      if (seen.has(issue.id)) return false;
      seen.add(issue.id);
      return true;
    });
    return { ...section, issues: uniqueIssues };
  });

  // Debug logging
  const totalBefore = result.sections.reduce((s, sec) => s + sec.issues.length, 0);
  const totalAfter = deduplicatedSections.reduce((s, sec) => s + sec.issues.length, 0);
  console.log(`[ResultsDashboard] Issues: ${totalBefore} -> ${totalAfter} (deduplicated)`);

  return (
    <div className="mt-12 space-y-8">
      {/* Overall Score */}
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">
          Общий результат аудита
        </h2>
        <div className="flex flex-col items-center">
          <div className={`score-circle ${getScoreClass(result.overall_score)} mb-4`}>
            {result.overall_score}
          </div>
          <p className="text-slate-600 text-center max-w-md">
            Сайт: <span className="font-medium text-slate-900">{result.url}</span>
          </p>
          <p className="text-slate-500 text-sm mt-2">
            Аудит выполнен: {new Date(result.scanned_at).toLocaleString("ru-RU")}
          </p>
        </div>
      </div>

      {/* Section Scores */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {deduplicatedSections.map((section, idx) => {
          const Icon = sectionIcons[section.section] || BarChart3;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary-100 rounded-lg">
                    <Icon className="w-5 h-5 text-primary-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">
                    {getSectionName(section.section)}
                  </h3>
                </div>
                <div className={`score-circle w-16 h-16 text-lg ${getScoreClass(section.score)}`}>
                  {section.score}
                </div>
              </div>
              <p className="text-sm text-slate-600 mb-4">{section.summary}</p>
              <div className="space-y-2">
                {section.issues.slice(0, 3).map((issue, i) => {
                  const config = severityConfig[issue.severity] || severityConfig.info;
                  const IssueIcon = config.icon;
                  return (
                    <div key={i} className={`flex items-start gap-2 p-2 rounded ${config.color} text-sm`}>
                      <IssueIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-medium">{issue.title}</span>
                        {issue.recommendation && (
                          <p className="text-xs mt-1 opacity-80">{issue.recommendation}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {section.issues.length > 3 && (
                  <p className="text-xs text-slate-500 text-center">
                    + ещё {section.issues.length - 3} проверок
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Issues */}
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">
          Детальные результаты
        </h2>
        <div className="space-y-6">
          {deduplicatedSections.map((section, idx) => (
            <div key={idx}>
              <h3 className="font-semibold text-slate-800 mb-3">
                {getSectionName(section.section)}
              </h3>
              <div className="space-y-2">
                {section.issues.map((issue, i) => {
                  const config = severityConfig[issue.severity] || severityConfig.info;
                  const IssueIcon = config.icon;
                  return (
                    <div
                      key={i}
                      className={`border rounded-lg p-4 ${config.color} ${
                        issue.status === "pass" ? "opacity-70" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <IssueIcon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{issue.id}</span>
                            <span className="font-medium">{issue.title}</span>
                          </div>
                          {issue.description && (
                            <p className="text-sm mt-1 opacity-80">{issue.description}</p>
                          )}
                          {issue.recommendation && (
                            <p className="text-sm mt-2 font-medium">
                              💡 {issue.recommendation}
                            </p>
                          )}
                          {issue.details && (
                            <p className="text-xs mt-2 font-mono bg-white bg-opacity-50 p-2 rounded">
                              {issue.details}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
