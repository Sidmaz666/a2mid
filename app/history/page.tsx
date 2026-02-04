"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { History, ArrowLeft, Trash2, Calendar, Music, Clock, Play } from "lucide-react";
import { getAllProjects, deleteProject, Project } from "@/lib/db";
import BackgroundAnimation from "@/components/BackgroundAnimation";

export default function HistoryPage() {
    const router = useRouter();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadProjects();
    }, []);

    const loadProjects = async () => {
        const data = await getAllProjects();
        setProjects(data);
        setLoading(false);
    };

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this project?")) {
            await deleteProject(id);
            await loadProjects();
        }
    };

    const handleOpenProject = (id: string) => {
        router.push(`/results?id=${id}`);
    };

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="min-h-screen bg-[#050505] text-white flex flex-col font-sans selection:bg-blue-500/30 overflow-hidden relative">
            <BackgroundAnimation />

            <div className="relative z-10 flex flex-col h-screen">
                <header className="flex items-center justify-between px-10 py-8 border-b border-white/5 bg-[#0d0d0d]/80 backdrop-blur-xl">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => router.push('/')}
                            className="p-3 hover:bg-white/5 rounded-full transition-all group"
                        >
                            <ArrowLeft className="w-6 h-6 text-gray-400 group-hover:text-white transition-colors" />
                        </button>
                        <div className="flex flex-col">
                            <h1 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
                                <History className="w-6 h-6 text-blue-500" />
                                Project History
                            </h1>
                            <span className="text-[10px] uppercase tracking-[0.3em] text-gray-500 font-bold">Archives // Core Engine v2.0</span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto px-10 py-12 custom-scrollbar">
                    <div className="max-w-6xl mx-auto">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center h-64 gap-4">
                                <div className="w-12 h-12 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Accessing Database...</span>
                            </div>
                        ) : projects.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-96 border border-white/5 rounded-[2rem] bg-white/[0.02] border-dashed">
                                <History className="w-16 h-16 text-gray-800 mb-6" />
                                <h2 className="text-xl font-black uppercase tracking-widest text-gray-400">No Projects Found</h2>
                                <p className="text-gray-600 mt-2 text-sm uppercase tracking-wider">Start transcribing to build your library</p>
                                <button
                                    onClick={() => router.push('/')}
                                    className="mt-8 px-8 py-4 bg-blue-600 hover:bg-blue-700 rounded-xl font-black text-sm uppercase tracking-widest transition-all"
                                >
                                    Initialize New Project
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {projects.map((project) => (
                                    <div
                                        key={project.id}
                                        onClick={() => handleOpenProject(project.id)}
                                        className="group relative bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 flex items-center justify-between hover:border-blue-500/30 hover:bg-[#121212] transition-all cursor-pointer overflow-hidden shadow-2xl"
                                    >
                                        {/* Background Glow */}
                                        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity blur-xl" />

                                        <div className="relative flex items-center gap-8">
                                            <div className="w-14 h-14 bg-blue-500/10 rounded-xl flex items-center justify-center border border-blue-500/20 group-hover:scale-110 transition-transform">
                                                <Music className="w-6 h-6 text-blue-500" />
                                            </div>

                                            <div className="flex flex-col gap-1">
                                                <h3 className="text-lg font-black uppercase tracking-tight text-white group-hover:text-blue-400 transition-colors">
                                                    {project.name || "Untitled Project"}
                                                </h3>
                                                <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                                                    <span className="flex items-center gap-1.5 border-r border-white/10 pr-4">
                                                        <Calendar className="w-3 h-3" />
                                                        {formatDate(project.date)}
                                                    </span>
                                                    <span className="flex items-center gap-1.5 border-r border-white/10 pr-4">
                                                        <Clock className="w-3 h-3" />
                                                        {isNaN(project.duration) ? "0" : Math.floor(project.duration)}s
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <Music className="w-3 h-3" />
                                                        {project.notes.length} Notes
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={(e) => handleDelete(e, project.id)}
                                                className="p-3 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                                title="Delete Project"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                            <div className="flex items-center gap-2 px-5 py-2.5 bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20">
                                                <Play className="w-3 h-3 fill-current" />
                                                Open
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(59, 130, 246, 0.2);
                }
            `}</style>
        </div>
    );
}
