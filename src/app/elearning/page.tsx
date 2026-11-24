"use client";

import React from "react";
import { useAppStore } from "@/context/AppStoreContext";
import { ElearningAcademyView } from "@/components/role-views";

export default function ElearningRoutePage() {
  const { elearningModules, toggleElearningLesson } = useAppStore();

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <ElearningAcademyView
        modules={elearningModules}
        onToggleLesson={toggleElearningLesson}
      />
    </div>
  );
}
