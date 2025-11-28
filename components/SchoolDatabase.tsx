import React, { useState } from 'react';
import { School } from '../types';
import { Search, Filter, Upload, MapPin, DollarSign, Book, Loader2, School as SchoolIcon, Plus, X, Trash2, Edit2, Save } from 'lucide-react';
import { parseSchoolDocument } from '../services/geminiService';

interface SchoolDatabaseProps {
  schools: School[];
  setSchools: React.Dispatch<React.SetStateAction<School[]>>;
}

const SchoolDatabase: React.FC<SchoolDatabaseProps> = ({ schools, setSchools }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCountry, setFilterCountry] = useState('All');
  const [isUploading, setIsUploading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'VIEW' | 'EDIT' | 'ADD'>('VIEW');
  const [currentSchool, setCurrentSchool] = useState<School | null>(null);
  
  // Temporary state for editing
  const [editForm, setEditForm] = useState<Partial<School>>({});

  const countries = ['All', 'USA', 'Canada', 'UK', 'Australia'];

  // --- Actions ---

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    const mockContent = `
      Brochure for ${file.name.replace('.pdf', '')}
      Location: Boston, Massachusetts.
      Type: University.
      Tuition: Approx $52,000 per year.
      Popular Programs: Biotechnology, International Business, Law.
      Admission: GPA 3.0 minimum, TOEFL 80.
      Key features: Located downtown, great internship opportunities (CPT available).
    `;

    try {
      const newSchoolData = await parseSchoolDocument(file.name, mockContent);
      
      const newSchool: School = {
        id: Date.now().toString(),
        name: newSchoolData.name || 'Unknown School',
        location: newSchoolData.location || 'Unknown Location',
        country: newSchoolData.country || 'USA',
        type: (newSchoolData.type as any) || 'University',
        programs: newSchoolData.programs || [],
        tuitionRange: newSchoolData.tuitionRange || 'TBD',
        requirements: newSchoolData.requirements || {},
        tags: newSchoolData.tags || [],
        updatedAt: new Date().toISOString().split('T')[0]
      };

      setSchools(prev => [newSchool, ...prev]);
      alert(`成功匯入院校資料: ${newSchool.name}`);
    } catch (e) {
      alert("匯入失敗，請確認檔案格式或稍後再試。");
    } finally {
      setIsUploading(false);
      event.target.value = ''; 
    }
  };

  const openAddModal = () => {
    setEditForm({
      name: '',
      location: '',
      country: 'USA',
      type: 'University',
      programs: [],
      tuitionRange: '',
      requirements: { gpa: '', toefl: '', ielts: '' },
      tags: [],
    });
    setModalMode('ADD');
    setIsModalOpen(true);
  };

  const openViewModal = (school: School) => {
    setCurrentSchool(school);
    setEditForm(school); // Pre-fill in case they switch to edit
    setModalMode('VIEW');
    setIsModalOpen(true);
  };

  const handleEdit = () => {
    setModalMode('EDIT');
  };

  const handleDelete = () => {
    if (!currentSchool) return;
    if (confirm(`確定要刪除 ${currentSchool.name} 嗎？此動作無法復原。`)) {
      setSchools(prev => prev.filter(s => s.id !== currentSchool.id));
      setIsModalOpen(false);
    }
  };

  const handleSave = () => {
    if (!editForm.name) {
      alert("學校名稱為必填");
      return;
    }

    if (modalMode === 'ADD') {
      const newSchool: School = {
        id: Date.now().toString(),
        name: editForm.name!,
        location: editForm.location || '',
        country: editForm.country || '',
        type: editForm.type as any || 'University',
        programs: typeof editForm.programs === 'string' ? (editForm.programs as string).split(',').map((s: string) => s.trim()) : (editForm.programs || []),
        tuitionRange: editForm.tuitionRange || '',
        requirements: editForm.requirements || {},
        tags: typeof editForm.tags === 'string' ? (editForm.tags as string).split(',').map((s: string) => s.trim()) : (editForm.tags || []),
        updatedAt: new Date().toISOString().split('T')[0]
      };
      setSchools(prev => [newSchool, ...prev]);
    } else if (modalMode === 'EDIT' && currentSchool) {
      setSchools(prev => prev.map(s => s.id === currentSchool.id ? {
        ...s,
        ...editForm,
        // Ensure arrays are handled if input was comma-separated string
        programs: Array.isArray(editForm.programs) ? editForm.programs : (editForm.programs as unknown as string).split(',').map((s: string) => s.trim()),
        tags: Array.isArray(editForm.tags) ? editForm.tags : (editForm.tags as unknown as string).split(',').map((s: string) => s.trim()),
        updatedAt: new Date().toISOString().split('T')[0]
      } as School : s));
    }

    setIsModalOpen(false);
  };

  // --- Render Helpers ---

  const filteredSchools = schools.filter(school => {
    const matchesSearch = 
      school.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      school.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCountry = filterCountry === 'All' || school.country === filterCountry;
    return matchesSearch && matchesCountry;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto relative">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">合作院校資料庫</h2>
          <p className="text-gray-500 mt-1">快速查詢學校入學要求、學費與特色</p>
        </div>
        
        <div className="flex gap-3">
          <label className={`flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors shadow-sm ${isUploading ? 'opacity-75 pointer-events-none' : ''}`}>
            {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
            <span className="font-medium text-sm">{isUploading ? 'AI 解析中...' : '上傳手冊解析'}</span>
            <input type="file" className="hidden" accept=".pdf,.xlsx,.docx" onChange={handleFileUpload} disabled={isUploading} />
          </label>

          <button 
            onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors shadow-sm"
          >
            <Plus size={18} />
            <span className="font-medium text-sm">新增校所</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜尋學校名稱、標籤 (e.g., STEM)..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm text-gray-900 placeholder-gray-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-gray-400" />
          <select 
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
            value={filterCountry}
            onChange={(e) => setFilterCountry(e.target.value)}
          >
            {countries.map(c => <option key={c} value={c}>{c === 'All' ? '所有國家' : c}</option>)}
          </select>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSchools.map(school => (
          <div 
            key={school.id} 
            onClick={() => openViewModal(school)}
            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col cursor-pointer group"
          >
            <div className="h-2 bg-teal-500 w-full group-hover:bg-teal-600 transition-colors"></div>
            <div className="p-6 flex-1">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2 py-1 rounded-full">{school.type}</span>
                <span className="text-xs text-gray-400">{school.country}</span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1" title={school.name}>{school.name}</h3>
              <div className="flex items-center text-gray-500 text-sm mb-4">
                <MapPin size={14} className="mr-1" />
                {school.location}
              </div>
              
              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <DollarSign size={16} className="mt-0.5 text-gray-400 shrink-0" />
                  <span>{school.tuitionRange} / year</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <Book size={16} className="mt-0.5 text-gray-400 shrink-0" />
                  <span className="line-clamp-2">{school.programs.join(', ')}</span>
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg mb-4">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Admission Reqs</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700">
                  {school.requirements.gpa && <span>GPA: <b>{school.requirements.gpa}</b></span>}
                  {school.requirements.toefl && <span>TOEFL: <b>{school.requirements.toefl}</b></span>}
                  {school.requirements.ielts && <span>IELTS: <b>{school.requirements.ielts}</b></span>}
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex flex-wrap gap-2">
              {school.tags.map(tag => (
                <span key={tag} className="text-xs text-gray-500 bg-white border border-gray-200 px-2 py-1 rounded">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredSchools.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <SchoolIcon size={48} className="mx-auto mb-4 opacity-30" />
          <p>沒有找到符合條件的學校</p>
        </div>
      )}

      {/* --- Modal --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-xl font-bold text-gray-800">
                {modalMode === 'ADD' ? '新增學校資料' : modalMode === 'EDIT' ? '編輯學校資料' : '學校詳細資料'}
              </h3>
              <div className="flex items-center gap-2">
                {modalMode === 'VIEW' && (
                  <>
                    <button onClick={handleEdit} className="p-2 text-gray-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors" title="編輯">
                      <Edit2 size={20} />
                    </button>
                    <button onClick={handleDelete} className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="刪除">
                      <Trash2 size={20} />
                    </button>
                  </>
                )}
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors">
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-8 space-y-6">
              {modalMode === 'VIEW' && currentSchool ? (
                // VIEW MODE
                <div className="space-y-6">
                   <div className="flex items-center justify-between">
                     <div>
                       <h2 className="text-3xl font-bold text-gray-900">{currentSchool.name}</h2>
                       <div className="flex items-center text-gray-500 mt-2">
                         <MapPin size={16} className="mr-1" />
                         {currentSchool.location}, {currentSchool.country}
                       </div>
                     </div>
                     <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-sm font-semibold">{currentSchool.type}</span>
                   </div>

                   <div className="grid grid-cols-2 gap-6">
                     <div className="bg-gray-50 p-4 rounded-xl">
                       <p className="text-sm text-gray-500 mb-1">Tuition Range</p>
                       <p className="font-semibold text-gray-800">{currentSchool.tuitionRange}</p>
                     </div>
                     <div className="bg-gray-50 p-4 rounded-xl">
                       <p className="text-sm text-gray-500 mb-1">Updated At</p>
                       <p className="font-semibold text-gray-800">{currentSchool.updatedAt}</p>
                     </div>
                   </div>

                   <div>
                     <h4 className="font-bold text-gray-800 mb-2 flex items-center gap-2"><Book size={18} /> Popular Programs</h4>
                     <div className="flex flex-wrap gap-2">
                       {currentSchool.programs.map(p => (
                         <span key={p} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-sm">{p}</span>
                       ))}
                     </div>
                   </div>

                   <div>
                     <h4 className="font-bold text-gray-800 mb-2">Admission Requirements</h4>
                     <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-gray-400 uppercase">GPA</p>
                          <p className="font-medium">{currentSchool.requirements.gpa || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase">TOEFL</p>
                          <p className="font-medium">{currentSchool.requirements.toefl || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase">IELTS</p>
                          <p className="font-medium">{currentSchool.requirements.ielts || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 uppercase">SAT/GRE</p>
                          <p className="font-medium">{currentSchool.requirements.sat || '-'}</p>
                        </div>
                     </div>
                   </div>

                   <div>
                     <h4 className="font-bold text-gray-800 mb-2">Tags</h4>
                     <div className="flex flex-wrap gap-2">
                       {currentSchool.tags.map(t => (
                         <span key={t} className="text-xs text-gray-500 border border-gray-200 px-2 py-1 rounded">#{t}</span>
                       ))}
                     </div>
                   </div>
                </div>
              ) : (
                // EDIT / ADD MODE
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">學校名稱 School Name</label>
                      <input 
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        value={editForm.name || ''}
                        onChange={e => setEditForm({...editForm, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">地點 Location</label>
                      <input 
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        value={editForm.location || ''}
                        onChange={e => setEditForm({...editForm, location: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">國家 Country</label>
                      <select 
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
                        value={editForm.country || 'USA'}
                        onChange={e => setEditForm({...editForm, country: e.target.value})}
                      >
                        {countries.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">類型 Type</label>
                      <select 
                         className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
                         value={editForm.type || 'University'}
                         onChange={e => setEditForm({...editForm, type: e.target.value as any})}
                      >
                        <option value="University">University</option>
                        <option value="High School">High School</option>
                        <option value="Language School">Language School</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">學費範圍 Tuition</label>
                      <input 
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                        placeholder="e.g. $40,000 - $50,000"
                        value={editForm.tuitionRange || ''}
                        onChange={e => setEditForm({...editForm, tuitionRange: e.target.value})}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">熱門科系 Programs (以逗號分隔)</label>
                    <input 
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      value={Array.isArray(editForm.programs) ? editForm.programs.join(', ') : editForm.programs || ''}
                      onChange={e => setEditForm({...editForm, programs: e.target.value})}
                      placeholder="Computer Science, Business, Engineering"
                    />
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                    <p className="text-sm font-bold text-gray-700 mb-3">入學要求 Requirements</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                         <label className="block text-xs text-gray-500 mb-1">GPA</label>
                         <input className="w-full p-2 text-sm border border-gray-300 rounded" value={editForm.requirements?.gpa || ''} onChange={e => setEditForm({...editForm, requirements: {...editForm.requirements, gpa: e.target.value}})} />
                      </div>
                      <div>
                         <label className="block text-xs text-gray-500 mb-1">TOEFL</label>
                         <input className="w-full p-2 text-sm border border-gray-300 rounded" value={editForm.requirements?.toefl || ''} onChange={e => setEditForm({...editForm, requirements: {...editForm.requirements, toefl: e.target.value}})} />
                      </div>
                      <div>
                         <label className="block text-xs text-gray-500 mb-1">IELTS</label>
                         <input className="w-full p-2 text-sm border border-gray-300 rounded" value={editForm.requirements?.ielts || ''} onChange={e => setEditForm({...editForm, requirements: {...editForm.requirements, ielts: e.target.value}})} />
                      </div>
                      <div>
                         <label className="block text-xs text-gray-500 mb-1">SAT/GRE</label>
                         <input className="w-full p-2 text-sm border border-gray-300 rounded" value={editForm.requirements?.sat || ''} onChange={e => setEditForm({...editForm, requirements: {...editForm.requirements, sat: e.target.value}})} />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">標籤 Tags (以逗號分隔)</label>
                    <input 
                      className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                      value={Array.isArray(editForm.tags) ? editForm.tags.join(', ') : editForm.tags || ''}
                      onChange={e => setEditForm({...editForm, tags: e.target.value})}
                      placeholder="STEM, Urban, Top 50"
                    />
                  </div>

                </div>
              )}
            </div>

            {/* Modal Footer */}
            {(modalMode === 'EDIT' || modalMode === 'ADD') && (
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={handleSave}
                  className="px-5 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors flex items-center gap-2"
                >
                  <Save size={18} />
                  儲存
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default SchoolDatabase;