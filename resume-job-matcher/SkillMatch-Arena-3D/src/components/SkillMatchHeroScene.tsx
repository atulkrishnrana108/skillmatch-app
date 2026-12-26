"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SkillMatchHero3D from "@/components/hero/SkillMatchHero3D";

export default function SkillMatchHeroScene() {
  const router = useRouter();
  const [skill, setSkill] = useState<string | null>(null);
  return (
    <div className="skillmatch-hero-theme">
      <p className="hero-demo-label">Interactive preview · Sample data</p>
      <SkillMatchHero3D
        highlightedSkill={skill}
        onSelectSkill={name => setSkill(previous => previous === name ? null : name)}
        onInspectJob={() => router.push("/jobs")}
      />
    </div>
  );
}
