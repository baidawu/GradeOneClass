/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { Table, Search, ArrowUpDown, ChevronLeft, ChevronRight, Download, Filter, Percent } from "lucide-react";
import { StudentScore, ExamStats } from "../types";
import { calculateMean, calculateStdDev, calculateCoefficientOfVariation } from "../utils/statistics";

interface DataGridProps {
  students: StudentScore[];
  exams: string[];
  examStats: Record<string, ExamStats>;
}

type SortField = "name" | "mean" | "stdDev" | "cv";
type SortOrder = "asc" | "desc";

export default function DataGrid({ students, exams, examStats }: DataGridProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Process rows with standard stats pre-calculated
  const tableRows = useMemo(() => {
    return students.map(student => {
      const scoresArr = exams
        .map(ex => student.scores[ex])
        .filter(v => v !== undefined && v !== null && !isNaN(v));
      
      const mean = calculateMean(scoresArr);
      const stdDev = calculateStdDev(scoresArr);
      const cv = calculateCoefficientOfVariation(scoresArr);
      
      return {
        student,
        mean,
        stdDev,
        cv,
        scoresCount: scoresArr.length
      };
    });
  }, [students, exams]);

  // Apply search query and sorting
  const filteredAndSortedRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    
    // Filter
    let result = tableRows;
    if (query) {
      result = tableRows.filter(row => 
        row.student.name.toLowerCase().includes(query)
      );
    }
    
    // Sort
    result = [...result].sort((a, b) => {
      let valA: any = 0;
      let valB: any = 0;
      
      if (sortField === "name") {
        valA = a.student.name;
        valB = b.student.name;
        return sortOrder === "asc" 
          ? String(valA).localeCompare(String(valB), "zh") 
          : String(valB).localeCompare(String(valA), "zh");
      } else if (sortField === "mean") {
        valA = a.mean;
        valB = b.mean;
      } else if (sortField === "stdDev") {
        valA = a.stdDev;
        valB = b.stdDev;
      } else if (sortField === "cv") {
        valA = a.cv;
        valB = b.cv;
      }
      
      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    
    return result;
  }, [tableRows, searchQuery, sortField, sortOrder]);

  // Determine pagination bounds
  const totalItems = filteredAndSortedRows.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedRows.slice(start, start + itemsPerPage);
  }, [filteredAndSortedRows, currentPage]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc"); // Default to high-to-low on first click
    }
    setCurrentPage(1); // Reset page to first
  };

  const scoreCellClass = (score: number | undefined) => {
    if (score === undefined) return "text-slate-300 italic";
    if (score < 60) return "text-rose-600 font-bold bg-rose-50/40 rounded-sm";
    if (score >= 90) return "text-emerald-700 font-bold bg-emerald-50/50 rounded-sm";
    return "text-slate-700 font-medium";
  };

  const triggerExportCSV = () => {
    // Generate simple CSV contents
    const csvHeaders = ["姓名", ...exams, "平均分", "标准差", "变异系数(CV)"].join(",");
    const csvContent = tableRows.map(row => {
      const examScoresStr = exams.map(ex => {
        const s = row.student.scores[ex];
        return s !== undefined ? s : "";
      }).join(",");
      return `"${row.student.name}",${examScoresStr},${row.mean.toFixed(2)},${row.stdDev.toFixed(2)},${(row.cv * 100).toFixed(2)}%`;
    }).join("\n");
    
    const rawCSV = "\uFEFF" + csvHeaders + "\n" + csvContent; // adding BOM for Excel encoding compatibility
    const blob = new Blob([rawCSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "全班学生成绩统计及指标分析表.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="data-grid-tab" className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6 space-y-4">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
            <Table className="w-4 h-4 text-indigo-500" />
            <span>成绩指标明细表</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">表格包含每名学生的详细测试分数、跨考平均分、物理波动离散度、变异系数等统计</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-slate-400" />
            <input
              id="grid-search-input"
              type="text"
              placeholder="快速搜索姓名"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-500 transition-all duration-200"
            />
          </div>

          <button
            id="csv-export-button"
            onClick={triggerExportCSV}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl transition duration-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出统计结果CVS</span>
          </button>
        </div>
      </div>

      {/* Main Table view */}
      <div className="overflow-x-auto rounded-xl border border-slate-100">
        <table className="w-full text-left text-xs text-slate-600 min-w-[850px]">
          <thead className="bg-slate-50 uppercase text-[10px] text-slate-400 font-semibold border-b border-slate-100">
            <tr>
              <th 
                className="py-3 px-4 text-slate-600 font-bold cursor-pointer select-none"
                onClick={() => handleSort("name")}
              >
                <div className="flex items-center gap-1">
                  <span>学生姓名</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              {exams.map(exam => (
                <th key={exam} className="py-3 px-3 text-slate-500">
                  {exam}
                </th>
              ))}
              <th 
                className="py-3 px-3 text-slate-600 font-bold cursor-pointer select-none"
                onClick={() => handleSort("mean")}
              >
                <div className="flex items-center gap-1">
                  <span>平均成绩 (μ)</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th 
                className="py-3 px-3 text-slate-600 font-bold cursor-pointer select-none"
                onClick={() => handleSort("stdDev")}
              >
                <div className="flex items-center gap-1">
                  <span>标准差 (σ)</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th 
                className="py-3 px-4 text-slate-600 font-bold cursor-pointer select-none"
                onClick={() => handleSort("cv")}
              >
                <div className="flex items-center gap-1">
                  <span className="text-indigo-600 font-extrabold">变异系数</span>
                  <ArrowUpDown className="w-3 h-3 text-indigo-400" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedRows.length > 0 ? (
              paginatedRows.map((row, idx) => (
                <tr key={row.student.name} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">{row.student.name}</td>
                  {exams.map(exam => {
                    const score = row.student.scores[exam];
                    return (
                      <td key={exam} className="py-3 px-3 font-mono">
                        <span className={`px-2 py-0.5 ${scoreCellClass(score)}`}>
                          {score !== undefined ? score.toFixed(1) : "—"}
                        </span>
                      </td>
                    );
                  })}
                  <td className="py-3 px-3 font-mono font-bold text-slate-800">{row.mean.toFixed(2)}</td>
                  <td className="py-3 px-3 font-mono text-slate-500">{row.stdDev.toFixed(2)}</td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-600 bg-indigo-50/20">
                    {(row.cv * 100).toFixed(2)}%
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={exams.length + 4} className="py-8 text-center text-slate-400">
                  没有找到符合搜索条件的成绩记录
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex items-center justify-between pt-2">
        <span className="text-[11px] text-slate-400">
          显示第 {Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)} - {Math.min(currentPage * itemsPerPage, totalItems)} 条记录，共 {totalItems} 条
        </span>

        <div className="flex items-center space-x-1.5">
          <button
            id="btn-prev-page"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            className="p-1 px-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-100 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          
          <span className="text-xs font-mono font-bold text-slate-600">
            {currentPage} / {totalPages}
          </span>

          <button
            id="btn-next-page"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            className="p-1 px-2.5 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-100 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none transition shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
