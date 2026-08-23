import React, { useState, useEffect, useRef } from 'react';
import {
  fetchNames,
  addPerson,
  deletePerson,
  updatePerson,
  Person,
} from './lib/api';
import {
  UserPlus,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  RefreshCw,
  Users,
} from 'lucide-react';

export default function App() {
  const [names, setNames] = useState<Person[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Inline editing state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const firstNameInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchNames();
      setNames(data);
    } catch (err) {
      console.error(err);
      setErrorMessage('خطا در دریافت اطلاعات. لطفا مجددا تلاش کنید.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fName = firstName.trim();
    const lName = lastName.trim();

    if (!fName || !lName) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const updated = await addPerson(fName, lName);
      setNames(updated);
      setFirstName('');
      setLastName('');
      firstNameInputRef.current?.focus();
    } catch (err) {
      console.error(err);
      setErrorMessage('خطا در ذخیره‌سازی نام. لطفا دوباره تلاش کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    setErrorMessage(null);
    try {
      const updated = await deletePerson(id);
      setNames(updated);
    } catch (err) {
      console.error(err);
      setErrorMessage('خطا در حذف مورد انتخاب شده.');
    }
  };

  const startEdit = (person: Person) => {
    setEditingId(person.id);
    setEditFirstName(person.firstName);
    setEditLastName(person.lastName);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditFirstName('');
    setEditLastName('');
  };

  const handleUpdate = async (id: number) => {
    const fName = editFirstName.trim();
    const lName = editLastName.trim();
    if (!fName || !lName) return;

    setIsUpdating(true);
    setErrorMessage(null);
    try {
      const updated = await updatePerson(id, fName, lName);
      setNames(updated);
      setEditingId(null);
    } catch (err) {
      console.error(err);
      setErrorMessage('خطا در ویرایش اطلاعات.');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredNames = names.filter((p) => {
    if (!searchQuery.trim()) return true;
    
    const standardizePersian = (text: string) => {
      if (!text) return '';
      return text
        .replace(/[آأإ]/g, 'ا')
        .replace(/[يئ]/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .toLowerCase();
    };

    const queryWords = standardizePersian(searchQuery).split(/\s+/).filter(Boolean);
    const fullNameStd = `${standardizePersian(p.firstName)} ${standardizePersian(p.lastName)}`;
    const idStr = String(p.id);

    return queryWords.every((word) => 
      fullNameStd.includes(word) || idStr.includes(word)
    );
  });

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-800 p-4 md:p-8 flex flex-col items-center">
      <main className="w-full max-w-2xl space-y-6">
        
        {/* Header */}
        <header className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 leading-tight">
                سامانه ثبت اسامی
              </h1>
              <p className="text-xs text-neutral-500 mt-0.5">
                تعداد کل: {names.length} نفر
              </p>
            </div>
          </div>

          <button
            onClick={loadData}
            disabled={isLoading}
            title="به‌روزرسانی لیست"
            className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </header>

        {/* Error notification */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-700 hover:text-red-900 text-xs px-2 py-1"
            >
              بستن
            </button>
          </div>
        )}

        {/* Registration Form */}
        <section className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm">
          <h2 className="text-base font-semibold text-neutral-900 mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-neutral-700" />
            <span>ثبت نام جدید</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="firstName"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  نام
                </label>
                <input
                  ref={firstNameInputRef}
                  id="firstName"
                  type="text"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  placeholder="مثال: علی"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white text-neutral-900"
                />
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  نام خانوادگی
                </label>
                <input
                  id="lastName"
                  type="text"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  placeholder="مثال: محمدی"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-transparent bg-white text-neutral-900"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSubmitting || !firstName.trim() || !lastName.trim()}
                className="w-full sm:w-auto px-6 py-2 bg-neutral-900 hover:bg-neutral-800 active:bg-neutral-950 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <span>ذخیره نام</span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* List Section */}
        <section className="bg-white border border-neutral-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-neutral-50/50">
            <h2 className="text-base font-semibold text-neutral-900">
              لیست افراد ثبت‌شده
            </h2>

            {names.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="جستجو در اسامی یا شناسه..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-9 pl-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="p-12 text-center text-neutral-500 text-sm">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-neutral-400" />
              در حال دریافت اسامی...
            </div>
          ) : filteredNames.length === 0 ? (
            <div className="p-12 text-center text-neutral-500 text-sm">
              {searchQuery.trim()
                ? 'موردی با این مشخصات یافت نشد.'
                : 'هنوز هیچ نامی ثبت نشده است.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-100/70 text-xs font-semibold text-neutral-600">
                    <th className="py-3 px-4 w-16 text-center">شناسه (ID)</th>
                    <th className="py-3 px-4">نام</th>
                    <th className="py-3 px-4">نام خانوادگی</th>
                    <th className="py-3 px-4 w-28 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filteredNames.map((person, index) => (
                    <tr
                      key={`person-${person.id}-${person.createdAt || index}-${index}`}
                      className="hover:bg-neutral-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 text-center text-xs font-semibold text-neutral-600">
                        {person.id}
                      </td>

                      {editingId === person.id ? (
                        <>
                          <td className="py-2 px-4">
                            <input
                              type="text"
                              value={editFirstName}
                              onChange={(e) => setEditFirstName(e.target.value)}
                              className="w-full px-2 py-1 text-xs border border-neutral-300 rounded focus:outline-none focus:ring-1 focus:ring-neutral-900"
                              autoFocus
                            />
                          </td>
                          <td className="py-2 px-4">
                            <input
                              type="text"
                              value={editLastName}
                              onChange={(e) => setEditLastName(e.target.value)}
                              className="w-full px-2 py-1 text-xs border border-neutral-300 rounded focus:outline-none focus:ring-1 focus:ring-neutral-900"
                            />
                          </td>
                          <td className="py-2 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => handleUpdate(person.id)}
                                disabled={isUpdating || !editFirstName.trim() || !editLastName.trim()}
                                title="ذخیره تغییرات"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition-colors disabled:opacity-50"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={cancelEdit}
                                title="انصراف"
                                className="p-1.5 text-neutral-500 hover:bg-neutral-100 rounded transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-3 px-4 font-medium text-neutral-900">
                            {person.firstName}
                          </td>
                          <td className="py-3 px-4 text-neutral-700">
                            {person.lastName}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => startEdit(person)}
                                title="ویرایش"
                                className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(person.id)}
                                title="حذف"
                                className="p-1.5 text-neutral-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
