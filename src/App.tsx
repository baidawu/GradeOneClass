/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { GraduationCap, Trash2, BarChart2, Search, Table, FileSpreadsheet, Sparkles } from "lucide-react";
import { StudentScore } from "./types";
import { computeAllExamsStats } from "./utils/statistics";
import FileUpload from "./components/FileUpload";
import ClassOverview from "./components/ClassOverview";
import StudentSearch from "./components/StudentSearch";
import DataGrid from "./components/DataGrid";

type TabId = "overview" | "search" | "matrix";

export default function App() {
  const [studentsData, setStudentsData] = useState<StudentScore[]>([]);
  const [examsList, setExamsList] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  // Load data callback
  const handleDataLoaded = (students: StudentScore[], exams: string[]) => {
    setStudentsData(students);
    setExamsList(exams);
    setActiveTab("overview"); // Auto switch to stats dashboard
  };

  // Pre-calculate class statistics for all exams
  const examStats = useMemo(() => {
    return computeAllExamsStats(studentsData, examsList);
  }, [studentsData, examsList]);

  const hasData = studentsData.length > 0;

  const handleResetData = () => {
    setStudentsData([]);
    setExamsList([]);
  };

  return (
    <div className="min-h-screen bg-slate-55 bg-[#F1F5F9] text-slate-800 font-sans antialiased selection:bg-blue-100 selection:text-blue-900 pb-12">
      {/* Dynamic Header */}
      <nav id="app-navbar" className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 text-white rounded-xl">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                学生成绩统计与分析系统
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-500 font-medium">
                局部离散度、变异系数、分位数与偏度学情分析平台
              </p>
            </div>
          </div>

          {hasData && (
            <div className="flex items-center space-x-4">
              {/* Quick stats tags */}
              <div className="hidden sm:flex items-center space-x-3 text-xs bg-slate-50 border border-slate-200 py-1 px-3 rounded-xl">
                <span className="text-slate-600">
                  学生: <strong className="text-blue-600 font-bold">{studentsData.length}</strong> 人
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-600">
                  测评: <strong className="text-blue-600 font-bold">{examsList.length}</strong> 轮
                </span>
              </div>

              {/* Reset button */}
              <button
                id="btn-reset-app"
                onClick={handleResetData}
                className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-rose-600 text-xs font-semibold py-1.5 px-3 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50 transition cursor-pointer active:scale-[0.98] bg-white shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">清除当前数据重新导入</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {!hasData ? (
          /* Empty / Upload View */
          <div className="max-w-3xl mx-auto space-y-8 py-8">
            <div className="text-center space-y-3">
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full border border-blue-200">
                <Sparkles className="w-3.5 h-3.5 fill-blue-50 animate-pulse text-blue-500" />
                <span>全本地脱机统计 · 隐私高度保护</span>
              </span>
              <h2 className="text-2xl sm:text-3.5xl font-semibold text-slate-900 tracking-tight leading-none">
                学生学情数据统计与分析指标
              </h2>
              <p className="text-xs sm:text-sm text-slate-550 max-w-xl mx-auto">
                快速导入班级测评 Excel 或 CSV 表格，无缝生成成绩变异度、多次测试平均值、标准离散差、四分位箱线图与偏差偏度。全部数据均在本地浏览器中处理。
              </p>
            </div>

            {/* Drag Zone */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <FileUpload onDataLoaded={handleDataLoaded} hasData={hasData} />
            </div>

            {/* Quick Feature highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold font-mono">
                  μ
                </div>
                <h4 className="font-bold text-slate-800">高阶统计指标</h4>
                <p className="text-slate-500 leading-relaxed">
                  一键获取平均分、标准离散差、百分位数，四分位数及偏度，直观掌握考试易损度和区分度。
                </p>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold font-mono">
                  %
                </div>
                <h4 className="font-bold text-slate-800">变异系数析取</h4>
                <p className="text-slate-500 leading-relaxed">
                  基于公式 <strong className="font-mono text-[10px] text-emerald-700">标准差 / 平均分</strong> 测算学生多次考试的波动幅度，精准捕捉成绩不稳定、偏科或浮躁考生。
                </p>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-pink-50 text-pink-700 flex items-center justify-center font-bold">
                  ⊞
                </div>
                <h4 className="font-bold text-slate-800">箱线图与趋势</h4>
                <p className="text-slate-500 leading-relaxed">
                  集成自适应 SVG 箱型散点图，直观审视高低成绩两极分化值与中间 50% 成绩分布区间。
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Active Analytics Dashboard View */
          <div className="space-y-6">
            {/* Nav Tabs Selector */}
            <div className="flex border-b border-slate-200">
              <button
                id="btn-tab-overview"
                onClick={() => setActiveTab("overview")}
                className={`flex items-center gap-2 py-3 px-5 text-sm font-semibold border-b-2 cursor-pointer transition-all duration-150 ${
                  activeTab === "overview"
                    ? "border-blue-600 text-blue-600 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                <span>班级整体数据概览</span>
              </button>

              <button
                id="btn-tab-search"
                onClick={() => setActiveTab("search")}
                className={`flex items-center gap-2 py-3 px-5 text-sm font-semibold border-b-2 cursor-pointer transition-all duration-150 ${
                  activeTab === "search"
                    ? "border-blue-600 text-blue-600 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Search className="w-4 h-4" />
                <span>单个学生分析与搜索</span>
              </button>

              <button
                id="btn-tab-matrix"
                onClick={() => setActiveTab("matrix")}
                className={`flex items-center gap-2 py-3 px-5 text-sm font-semibold border-b-2 cursor-pointer transition-all duration-150 ${
                  activeTab === "matrix"
                    ? "border-blue-600 text-blue-600 font-bold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Table className="w-4 h-4" />
                <span>全班成绩与指标大表</span>
              </button>
            </div>

            {/* Dynamic Panel Renderer */}
            <div id="active-tab-container" className="animate-fade-in duration-300">
              {activeTab === "overview" && (
                <ClassOverview
                  students={studentsData}
                  exams={examsList}
                  examStats={examStats}
                />
              )}

              {activeTab === "search" && (
                <StudentSearch
                  students={studentsData}
                  exams={examsList}
                  examStats={examStats}
                />
              )}

              {activeTab === "matrix" && (
                <DataGrid
                  students={studentsData}
                  exams={examsList}
                  examStats={examStats}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
