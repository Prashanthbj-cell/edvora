
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Course = {
  id: string;
  title: string;
  category: string | null;
};

type Unit = {
  id: string;
  course_id: string;
  section_id: string | null;
  title: string;
  description: string | null;
  unit_number: number;
};

type TopicSeed = {
  title: string;
  subtopics: string[];
};

type UnitSeed = {
  title: string;
  description: string;
  topics: TopicSeed[];
};

type SectionSeed = {
  title: string;
  units: UnitSeed[];
};

const topic = (title: string, ...subtopics: string[]): TopicSeed => ({
  title,
  subtopics,
});

const unit = (
  title: string,
  ...topics: TopicSeed[]
): UnitSeed => ({
  title,
  description: title,
  topics,
});

const syllabi: Record<string, SectionSeed[]> = {
  "CSIR-NET": [
    {
      title: "Life Sciences",
      units: [
        unit("Molecules and Their Interaction",
          topic("Structure of atoms and molecules", "Atomic structure", "Chemical bonds", "Molecular interactions"),
          topic("Biomolecules", "Carbohydrates", "Lipids", "Proteins", "Nucleic acids"),
          topic("Protein structure and function", "Primary to quaternary structure", "Protein folding", "Enzyme kinetics"),
          topic("Bioenergetics", "Laws of thermodynamics", "ATP", "Biological oxidation")
        ),
        unit("Cellular Organization",
          topic("Membrane structure and function", "Membrane models", "Transport mechanisms", "Membrane proteins"),
          topic("Cell organelles", "Nucleus", "Mitochondria", "Chloroplasts", "Endoplasmic reticulum", "Golgi apparatus"),
          topic("Cell cycle", "Cell cycle regulation", "Mitosis", "Meiosis"),
          topic("Cell communication", "Cell junctions", "Extracellular matrix", "Cell adhesion")
        ),
        unit("Fundamental Processes",
          topic("DNA replication", "Replication machinery", "Leading and lagging strands", "DNA repair"),
          topic("Transcription", "RNA polymerases", "Transcription regulation", "RNA processing"),
          topic("Translation", "Genetic code", "Ribosomes", "Protein synthesis"),
          topic("Gene regulation", "Prokaryotic regulation", "Eukaryotic regulation", "Epigenetics")
        ),
        unit("Cell Communication and Signalling",
          topic("Cell signalling", "Receptors", "Second messengers", "Signal transduction"),
          topic("Signalling pathways", "GPCR pathways", "MAPK pathway", "JAK-STAT pathway"),
          topic("Cellular responses", "Gene expression", "Cell proliferation", "Apoptosis")
        ),
        unit("Developmental Biology",
          topic("Gametogenesis and fertilization", "Spermatogenesis", "Oogenesis", "Fertilization"),
          topic("Early embryonic development", "Cleavage", "Gastrulation", "Organogenesis"),
          topic("Developmental mechanisms", "Morphogens", "Pattern formation", "Stem cells")
        ),
        unit("System Physiology – Plant",
          topic("Photosynthesis", "Light reactions", "Calvin cycle", "Photorespiration"),
          topic("Plant nutrition", "Mineral nutrition", "Nitrogen metabolism"),
          topic("Plant growth regulators", "Auxins", "Gibberellins", "Cytokinins", "ABA", "Ethylene"),
          topic("Plant responses", "Photoperiodism", "Vernalization", "Stress physiology")
        ),
        unit("System Physiology – Animal",
          topic("Nervous system", "Neurons", "Synaptic transmission", "Neurotransmitters"),
          topic("Endocrine system", "Hormones", "Hormone receptors", "Feedback regulation"),
          topic("Circulation and respiration", "Cardiovascular system", "Gas exchange", "Respiratory regulation"),
          topic("Excretion and osmoregulation", "Kidney function", "Osmotic balance")
        ),
        unit("Inheritance Biology",
          topic("Mendelian genetics", "Mendel's laws", "Linkage", "Gene interactions"),
          topic("Chromosomal inheritance", "Chromosome structure", "Recombination", "Chromosomal abnormalities"),
          topic("Population genetics", "Hardy-Weinberg principle", "Genetic drift", "Natural selection"),
          topic("Quantitative genetics", "Heritability", "Polygenic inheritance")
        ),
        unit("Diversity of Life Forms",
          topic("Classification", "Taxonomic hierarchy", "Systematics", "Phylogeny"),
          topic("Microbial diversity", "Bacteria", "Archaea", "Viruses"),
          topic("Plant diversity", "Algae", "Bryophytes", "Pteridophytes", "Gymnosperms", "Angiosperms"),
          topic("Animal diversity", "Invertebrates", "Vertebrates")
        ),
        unit("Ecological Principles",
          topic("Organism and environment", "Adaptation", "Environmental factors", "Niche"),
          topic("Population ecology", "Population growth", "Population regulation"),
          topic("Community ecology", "Species interactions", "Succession", "Biodiversity"),
          topic("Ecosystem ecology", "Energy flow", "Nutrient cycling", "Conservation")
        ),
        unit("Evolution and Behaviour",
          topic("Evolutionary theories", "Darwinism", "Modern synthesis", "Speciation"),
          topic("Evolutionary genetics", "Selection", "Genetic drift", "Molecular evolution"),
          topic("Animal behaviour", "Learning", "Communication", "Social behaviour")
        ),
        unit("Applied Biology",
          topic("Plant breeding", "Selection methods", "Hybridization", "Crop improvement"),
          topic("Animal biotechnology", "Transgenic animals", "Animal cell culture"),
          topic("Microbial applications", "Industrial microbiology", "Bioremediation"),
          topic("Biotechnology applications", "Recombinant products", "Diagnostics", "Therapeutics")
        ),
        unit("Methods in Biology",
          topic("Molecular biology techniques", "PCR", "Cloning", "Sequencing"),
          topic("Analytical techniques", "Chromatography", "Electrophoresis", "Mass spectrometry"),
          topic("Microscopy", "Light microscopy", "Electron microscopy", "Fluorescence microscopy"),
          topic("Biostatistics", "Experimental design", "Probability", "Statistical tests"),
          topic("Bioinformatics", "Sequence analysis", "Database searching", "Structural analysis")
        )
      ]
    }
  ],

  "DBT-BET": [
    {
      title: "General Aptitude and Quantitative Skills",
      units: [
        unit("Quantitative Aptitude",
          topic("Numerical ability", "Number systems", "Percentages", "Ratio and proportion"),
          topic("Mathematical reasoning", "Algebra", "Sequences", "Basic equations"),
          topic("Data interpretation", "Tables", "Graphs", "Charts")
        ),
        unit("Logical and Analytical Reasoning",
          topic("Logical reasoning", "Statements and conclusions", "Analogies", "Series"),
          topic("Analytical reasoning", "Patterns", "Arrangements", "Problem solving"),
          topic("Scientific reasoning", "Experimental interpretation", "Hypothesis testing")
        )
      ]
    },
    {
      title: "Core Biological Sciences",
      units: [
        unit("Biochemistry",
          topic("Biomolecules", "Proteins", "Carbohydrates", "Lipids", "Nucleic acids"),
          topic("Enzymology", "Enzyme kinetics", "Enzyme inhibition", "Regulation"),
          topic("Metabolism", "Glycolysis", "TCA cycle", "Oxidative phosphorylation"),
          topic("Molecular biology", "DNA replication", "Transcription", "Translation")
        ),
        unit("Cell Biology",
          topic("Cell structure", "Membranes", "Organelles", "Cytoskeleton"),
          topic("Cell cycle and division", "Mitosis", "Meiosis", "Cell cycle checkpoints"),
          topic("Cell signalling", "Receptors", "Second messengers", "Signal pathways")
        ),
        unit("Molecular Biology and Genetics",
          topic("Genetics", "Mendelian genetics", "Linkage", "Recombination"),
          topic("Gene expression", "Transcription", "Translation", "Gene regulation"),
          topic("Genomics", "Genome organization", "Sequencing", "Functional genomics")
        ),
        unit("Microbiology",
          topic("Microbial diversity", "Bacteria", "Archaea", "Viruses"),
          topic("Microbial physiology", "Growth", "Metabolism", "Environmental responses"),
          topic("Microbial genetics", "Mutation", "Gene transfer", "Regulation")
        ),
        unit("Immunology",
          topic("Immune system", "Innate immunity", "Adaptive immunity", "Immune cells"),
          topic("Antigens and antibodies", "Antigen recognition", "Antibody structure", "Antibody diversity"),
          topic("Immunological techniques", "ELISA", "Western blot", "Flow cytometry")
        ),
        unit("Plant and Animal Biology",
          topic("Plant physiology", "Photosynthesis", "Plant hormones", "Stress responses"),
          topic("Animal physiology", "Nervous system", "Endocrine system", "Organ systems"),
          topic("Developmental biology", "Embryogenesis", "Differentiation", "Stem cells")
        )
      ]
    },
    {
      title: "Biotechnology and Applied Sciences",
      units: [
        unit("Genetic Engineering",
          topic("Recombinant DNA technology", "Restriction enzymes", "Vectors", "DNA ligation"),
          topic("Gene cloning", "Cloning strategies", "Expression systems", "Screening"),
          topic("Genome editing", "CRISPR-Cas systems", "Gene targeting", "Applications")
        ),
        unit("Bioprocess Engineering",
          topic("Bioreactors", "Types of bioreactors", "Design", "Operation"),
          topic("Fermentation", "Batch culture", "Fed-batch culture", "Continuous culture"),
          topic("Downstream processing", "Cell disruption", "Purification", "Product recovery")
        ),
        unit("Analytical and Instrumental Techniques",
          topic("Chromatography", "HPLC", "GC", "Ion exchange"),
          topic("Electrophoresis", "Agarose gel", "SDS-PAGE", "Isoelectric focusing"),
          topic("Spectroscopy", "UV-visible", "Fluorescence", "Mass spectrometry"),
          topic("Microscopy", "Light microscopy", "Electron microscopy", "Confocal microscopy")
        ),
        unit("Bioinformatics and Computational Biology",
          topic("Biological databases", "NCBI", "UniProt", "PDB"),
          topic("Sequence analysis", "BLAST", "Alignment", "Phylogenetics"),
          topic("Structural bioinformatics", "Protein structure", "Molecular modelling")
        ),
        unit("Biotechnology Applications",
          topic("Medical biotechnology", "Diagnostics", "Vaccines", "Biopharmaceuticals"),
          topic("Agricultural biotechnology", "GM crops", "Plant tissue culture", "Molecular breeding"),
          topic("Environmental biotechnology", "Bioremediation", "Waste treatment", "Bioenergy")
        )
      ]
    }
  ],

  "GATE XL": [
    {
  title: "General Aptitude",
  units: [
    unit("Verbal Aptitude",
      topic("English grammar", "Parts of speech", "Sentence correction", "Grammar rules"),
      topic("Vocabulary", "Synonyms", "Antonyms", "Word usage"),
      topic("Reading comprehension", "Passage analysis", "Inference", "Main ideas")
    ),
    unit("Quantitative Aptitude",
      topic("Numerical ability", "Number systems", "Percentages", "Ratios and proportions"),
      topic("Numerical reasoning", "Averages", "Time and work", "Time and distance"),
      topic("Data interpretation", "Tables", "Graphs", "Charts")
    ),
    unit("Analytical and Spatial Aptitude",
      topic("Analytical reasoning", "Logical reasoning", "Patterns", "Sequences"),
      topic("Spatial aptitude", "Visual reasoning", "Spatial relationships", "Geometric patterns"),
      topic("Problem solving", "Critical reasoning", "Analytical problem solving")
    )
  ]
},
    {
      title: "XL-P: Chemistry (Compulsory)",
      units: [
        unit("Physical Chemistry",
          topic("Atomic structure", "Quantum numbers", "Electronic configuration"),
          topic("Chemical bonding", "Ionic bonding", "Covalent bonding", "Molecular orbital theory"),
          topic("Thermodynamics", "First law", "Second law", "Chemical equilibrium"),
          topic("Chemical kinetics", "Rate laws", "Reaction order", "Catalysis")
        ),
        unit("Organic Chemistry",
          topic("Organic reaction mechanisms", "Substitution", "Addition", "Elimination"),
          topic("Stereochemistry", "Chirality", "Isomerism", "Conformations"),
          topic("Functional groups", "Alcohols", "Carbonyl compounds", "Carboxylic acids")
        ),
        unit("Inorganic Chemistry",
          topic("Periodic properties", "Periodic trends", "Atomic properties"),
          topic("Coordination chemistry", "Coordination compounds", "Isomerism", "Crystal field theory"),
          topic("Main group chemistry", "s-block", "p-block", "Chemical reactivity")
        )
      ]
    },
    {
      title: "XL-Q: Biochemistry",
      units: [
        unit("Biomolecules and Metabolism",
          topic("Biomolecular structure", "Proteins", "Carbohydrates", "Lipids", "Nucleic acids"),
          topic("Enzymes", "Enzyme kinetics", "Inhibition", "Regulation"),
          topic("Metabolism", "Carbohydrate metabolism", "Lipid metabolism", "Amino acid metabolism")
        ),
        unit("Molecular Biology",
          topic("DNA and RNA", "Structure", "Replication", "Repair"),
          topic("Gene expression", "Transcription", "Translation", "Regulation"),
          topic("Molecular techniques", "PCR", "Cloning", "Sequencing")
        ),
        unit("Cell Biology and Genetics",
          topic("Cell organization", "Membranes", "Organelles", "Cytoskeleton"),
          topic("Genetics", "Mendelian genetics", "Linkage", "Mutation"),
          topic("Cell signalling", "Receptors", "Signal transduction", "Apoptosis")
        )
      ]
    },
    {
      title: "XL-R: Botany",
      units: [
        unit("Plant Diversity and Structure",
          topic("Plant classification", "Algae", "Bryophytes", "Pteridophytes", "Gymnosperms", "Angiosperms"),
          topic("Plant anatomy", "Plant tissues", "Root", "Stem", "Leaf"),
          topic("Plant reproduction", "Flowering", "Pollination", "Seed development")
        ),
        unit("Plant Physiology",
          topic("Photosynthesis", "Light reactions", "Carbon fixation"),
          topic("Plant hormones", "Auxin", "Gibberellin", "Cytokinin", "ABA"),
          topic("Plant growth and stress", "Photoperiodism", "Water stress", "Salt stress")
        ),
        unit("Plant Genetics and Biotechnology",
          topic("Plant genetics", "Inheritance", "Plant breeding", "Quantitative traits"),
          topic("Plant biotechnology", "Tissue culture", "Transformation", "Molecular markers")
        )
      ]
    },
    {
      title: "XL-S: Microbiology",
      units: [
        unit("Microbial Diversity and Physiology",
          topic("Microbial classification", "Bacteria", "Archaea", "Fungi", "Viruses"),
          topic("Microbial growth", "Growth curves", "Culture methods", "Growth control"),
          topic("Microbial metabolism", "Respiration", "Fermentation", "Photosynthesis")
        ),
        unit("Microbial Genetics",
          topic("Bacterial genetics", "Mutation", "Transformation", "Transduction", "Conjugation"),
          topic("Gene regulation", "Operons", "Regulatory mechanisms"),
          topic("Microbial genomics", "Genome organization", "Sequencing", "Comparative genomics")
        ),
        unit("Applied Microbiology",
          topic("Industrial microbiology", "Fermentation", "Enzyme production", "Antibiotics"),
          topic("Medical microbiology", "Pathogens", "Host interactions", "Diagnosis"),
          topic("Environmental microbiology", "Bioremediation", "Waste treatment", "Microbial ecology")
        )
      ]
    },
    {
      title: "XL-T: Zoology",
      units: [
        unit("Animal Diversity and Organization",
          topic("Animal classification", "Invertebrates", "Vertebrates", "Phylogeny"),
          topic("Animal structure", "Tissues", "Organ systems", "Comparative anatomy"),
          topic("Developmental biology", "Gametogenesis", "Fertilization", "Embryogenesis")
        ),
        unit("Animal Physiology",
          topic("Nervous system", "Neurons", "Synapses", "Neurotransmitters"),
          topic("Endocrine system", "Hormones", "Hormone action", "Regulation"),
          topic("Organ physiology", "Circulation", "Respiration", "Excretion", "Digestion")
        ),
        unit("Genetics and Evolution",
          topic("Genetics", "Inheritance", "Chromosomes", "Population genetics"),
          topic("Evolution", "Natural selection", "Speciation", "Evolutionary mechanisms")
        )
      ]
    },
    {
      title: "XL-U: Food Technology",
      units: [
        unit("Food Chemistry and Nutrition",
          topic("Food constituents", "Carbohydrates", "Proteins", "Lipids", "Vitamins"),
          topic("Food chemistry", "Food reactions", "Enzymatic browning", "Food additives"),
          topic("Human nutrition", "Nutritional requirements", "Deficiency disorders", "Dietary assessment")
        ),
        unit("Food Microbiology and Safety",
          topic("Food microorganisms", "Food spoilage", "Foodborne pathogens"),
          topic("Food preservation", "Thermal processing", "Cold storage", "Drying"),
          topic("Food safety", "HACCP", "Quality control", "Food standards")
        ),
        unit("Food Processing and Engineering",
          topic("Food processing", "Pasteurization", "Sterilization", "Fermentation"),
          topic("Food packaging", "Packaging materials", "Modified atmosphere packaging"),
          topic("Food quality", "Sensory evaluation", "Quality assurance", "Food analysis")
        )
      ]
    }
  ],

  "ICMR-BRET": [
    {
      title: "Section A – Aptitude and Analytical Skills",
      units: [
        unit("Quantitative and Numerical Ability",
          topic("Basic mathematics", "Number systems", "Percentages", "Ratios", "Averages"),
          topic("Data interpretation", "Tables", "Graphs", "Statistical charts"),
          topic("Probability", "Basic probability", "Distributions", "Applications")
        ),
        unit("Logical and Analytical Reasoning",
          topic("Logical reasoning", "Statements", "Conclusions", "Arguments"),
          topic("Analytical reasoning", "Patterns", "Sequences", "Problem solving"),
          topic("Scientific reasoning", "Hypothesis", "Experimental interpretation", "Evidence")
        ),
        unit("Research and Scientific Aptitude",
          topic("Research methodology", "Research questions", "Study design", "Scientific methods"),
          topic("Scientific communication", "Research papers", "Scientific writing", "Presentation"),
          topic("Research ethics", "Plagiarism", "Data integrity", "Responsible research")
        )
      ]
    },
    {
      title: "Section B – Fundamentals of Biomedical and Life Sciences",
      units: [
        unit("Biochemistry and Molecular Biology",
          topic("Biomolecules", "Proteins", "Carbohydrates", "Lipids", "Nucleic acids"),
          topic("Metabolism", "Carbohydrate metabolism", "Lipid metabolism", "Energy metabolism"),
          topic("Molecular biology", "Replication", "Transcription", "Translation", "Gene regulation")
        ),
        unit("Cell Biology and Genetics",
          topic("Cell structure", "Membranes", "Organelles", "Cytoskeleton"),
          topic("Cell cycle", "Cell division", "Cell cycle regulation", "Apoptosis"),
          topic("Genetics", "Mendelian inheritance", "Mutation", "Population genetics")
        ),
        unit("Microbiology and Immunology",
          topic("Microbiology", "Bacterial biology", "Viral biology", "Microbial physiology"),
          topic("Immunology", "Innate immunity", "Adaptive immunity", "Antibodies"),
          topic("Infection biology", "Pathogenesis", "Host-pathogen interactions", "Antimicrobial resistance")
        ),
        unit("Human Physiology and Disease Biology",
          topic("Human physiology", "Nervous system", "Endocrine system", "Organ systems"),
          topic("Disease mechanisms", "Inflammation", "Cancer biology", "Metabolic disorders"),
          topic("Clinical biology", "Biomarkers", "Diagnostic methods", "Disease monitoring")
        ),
        unit("Biotechnology and Research Methods",
          topic("Biotechnology", "Recombinant DNA", "Gene editing", "Cell culture"),
          topic("Analytical methods", "PCR", "ELISA", "Chromatography", "Mass spectrometry"),
          topic("Bioinformatics", "Sequence analysis", "Biological databases", "Data analysis")
        ),
        unit("Biostatistics and Research Design",
          topic("Biostatistics", "Descriptive statistics", "Inferential statistics", "Hypothesis testing"),
          topic("Study design", "Experimental design", "Controls", "Sample size"),
          topic("Data interpretation", "ROC analysis", "Correlation", "Regression")
        )
      ]
    },
    {
      title: "Section C – Domain-Specific Disciplines",
      units: [
        unit("Biochemistry",
          topic("Protein biochemistry", "Protein structure", "Protein purification", "Enzymology"),
          topic("Metabolism", "Metabolic pathways", "Bioenergetics", "Metabolic regulation"),
          topic("Analytical biochemistry", "Chromatography", "Electrophoresis", "Mass spectrometry")
        ),
        unit("Biotechnology",
          topic("Genetic engineering", "Cloning", "Expression systems", "Genome editing"),
          topic("Bioprocess technology", "Bioreactors", "Fermentation", "Downstream processing"),
          topic("Applied biotechnology", "Medical", "Agricultural", "Environmental")
        ),
        unit("Microbiology",
          topic("Microbial physiology", "Growth", "Metabolism", "Microbial genetics"),
          topic("Medical microbiology", "Pathogens", "Infection", "Antimicrobial resistance"),
          topic("Applied microbiology", "Industrial microbiology", "Environmental microbiology")
        ),
        unit("Biological Sciences",
          topic("Cell and molecular biology", "Cell signalling", "Gene expression", "Cell cycle"),
          topic("Genetics and evolution", "Inheritance", "Evolution", "Population genetics"),
          topic("Ecology and physiology", "Ecosystems", "Organismal physiology", "Adaptation")
        ),
        unit("Biostatistics",
          topic("Statistical foundations", "Probability", "Distributions", "Sampling"),
          topic("Statistical tests", "Parametric tests", "Non-parametric tests", "ANOVA"),
          topic("Advanced analysis", "Regression", "Survival analysis", "ROC analysis")
        ),
        unit("Public Health",
          topic("Epidemiology", "Incidence", "Prevalence", "Risk factors"),
          topic("Public health research", "Study designs", "Surveillance", "Screening"),
          topic("Health systems", "Health programmes", "Health indicators", "Population health")
        ),
        unit("Pharmacology",
          topic("General pharmacology", "Pharmacokinetics", "Pharmacodynamics", "Drug interactions"),
          topic("Drug action", "Receptors", "Dose-response", "Toxicology"),
          topic("Clinical pharmacology", "Clinical trials", "Drug safety", "Pharmacovigilance")
        ),
        unit("Nutrition",
          topic("Nutrients", "Macronutrients", "Micronutrients", "Vitamins"),
          topic("Human nutrition", "Nutritional requirements", "Deficiencies", "Diet assessment"),
          topic("Nutrition research", "Nutritional epidemiology", "Clinical nutrition")
        ),
        unit("Veterinary Science and Medicine",
          topic("Animal physiology", "Organ systems", "Reproduction", "Endocrinology"),
          topic("Veterinary pathology", "Disease mechanisms", "Infectious diseases"),
          topic("Veterinary research", "Animal models", "Animal ethics", "Experimental methods")
        ),
        unit("Nursing",
          topic("Fundamentals of nursing", "Patient care", "Clinical assessment"),
          topic("Clinical nursing", "Medical nursing", "Surgical nursing", "Community health"),
          topic("Nursing research", "Research methods", "Evidence-based practice")
        ),
        unit("Social and Behavioural Sciences",
          topic("Behavioural sciences", "Human behaviour", "Learning", "Cognition"),
          topic("Social determinants of health", "Socioeconomic factors", "Health behaviour"),
          topic("Research methods", "Qualitative research", "Quantitative research")
        )
      ]
    }
  ]
};

function detectSyllabus(course: Course): string | null {
  const text = `${course.category || ""} ${course.title}`.toLowerCase();

  if (text.includes("csir")) return "CSIR-NET";
  if (text.includes("dbt") || text.includes("bet")) return "DBT-BET";
  if (text.includes("gate") || text.includes("xl")) return "GATE XL";
  if (text.includes("icmr") || text.includes("bret")) return "ICMR-BRET";

  return null;
}

export default function AdminUnitsPage() {
  const router = useRouter();

  const [courses, setCourses] = useState<Course[]>([]);
const [units, setUnits] = useState<Unit[]>([]);
const [sections, setSections] = useState<
  { id: string; title: string; section_number: number }[]
>([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [unitNumber, setUnitNumber] = useState("1");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imported, setImported] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedCourse = courses.find((c) => c.id === courseId);
  const syllabusKey = selectedCourse ? detectSyllabus(selectedCourse) : null;
  const syllabus = syllabusKey ? syllabi[syllabusKey] : null;

  const fetchData = useCallback(async (id: string) => {
  if (!id) {
    setUnits([]);
    setSections([]);
    setImported(false);
    return;
  }

  const { data: sectionData, error: sectionError } = await supabase
    .from("course_sections")
    .select("id, title, section_number")
    .eq("course_id", id)
    .order("section_number", { ascending: true });

  if (sectionError) {
    setError(sectionError.message);
    return;
  }

  setSections(sectionData || []);

  const { data: unitData, error: unitError } = await supabase
    .from("course_units")
    .select("*")
    .eq("course_id", id)
    .order("unit_number", { ascending: true });

  if (unitError) {
    setError(unitError.message);
    return;
  }

  setUnits(unitData || []);
 setImported(false);
}, []);

  useEffect(() => {
    const initialize = async () => {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (profileError || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const { data, error: courseError } = await supabase
        .from("courses")
        .select("id, title, category")
        .order("created_at", { ascending: false });

      if (courseError) {
        setError(courseError.message);
      } else {
        setCourses(data || []);
      }

      setLoading(false);
    };

    initialize();
  }, [router]);

  const handleCourseChange = async (id: string) => {
    setCourseId(id);
    setError("");
    setSuccess("");
    setEditingId(null);
    setTitle("");
    setDescription("");
    setUnitNumber("1");
    await fetchData(id);
  };

  const importSyllabus = async () => {
  if (!courseId || !syllabus || !syllabusKey) {
    setError("This course does not have a recognised syllabus.");
    return;
  }

  if (imported) {
    setError("The syllabus has already been imported.");
    return;
  }

  if (!window.confirm(
    `Import the ${syllabusKey} syllabus for "${selectedCourse?.title}"? Existing content will be preserved.`
  )) return;

  setSaving(true);
  setError("");
  setSuccess("");

  try {
    let globalUnitNumber = 1;

    for (let sectionIndex = 0; sectionIndex < syllabus.length; sectionIndex++) {
      const sectionSeed = syllabus[sectionIndex];
      let sectionId: string;

      // Reuse an existing section or create it.
      const { data: existingSection, error: findSectionError } =
        await supabase
          .from("course_sections")
          .select("id")
          .eq("course_id", courseId)
          .eq("section_number", sectionIndex + 1)
          .maybeSingle();

      if (findSectionError) throw findSectionError;

      if (existingSection) {
        sectionId = existingSection.id;
      } else {
        const { data, error } = await supabase
          .from("course_sections")
          .insert({
            course_id: courseId,
            title: sectionSeed.title,
            section_number: sectionIndex + 1,
          })
          .select("id")
          .single();

        if (error || !data) {
          throw new Error(error?.message || "Could not create section.");
        }

        sectionId = data.id;
      }

      for (const unitSeed of sectionSeed.units) {
        let unitId: string;

        // Reuse an existing unit by title.
        const { data: existingUnit, error: findUnitError } =
          await supabase
            .from("course_units")
            .select("id, section_id")
            .eq("course_id", courseId)
            .eq("title", unitSeed.title)
            .maybeSingle();

        if (findUnitError) throw findUnitError;

        if (existingUnit) {
          unitId = existingUnit.id;

          // Assign existing units to their correct section.
          if (existingUnit.section_id !== sectionId) {
            const { error } = await supabase
              .from("course_units")
              .update({ section_id: sectionId })
              .eq("id", unitId);

            if (error) throw error;
          }
        } else {
          const { data, error } = await supabase
            .from("course_units")
            .insert({
              course_id: courseId,
              section_id: sectionId,
              title: unitSeed.title,
              description: unitSeed.description,
              unit_number: globalUnitNumber,
            })
            .select("id")
            .single();

          if (error || !data) {
            throw new Error(error?.message || "Could not create unit.");
          }

          unitId = data.id;
        }

        globalUnitNumber++;

        for (
          let topicIndex = 0;
          topicIndex < unitSeed.topics.length;
          topicIndex++
        ) {
          const topicSeed = unitSeed.topics[topicIndex];
          let topicId: string;

          // Reuse an existing topic or create it.
          const { data: existingTopic, error: findTopicError } =
            await supabase
              .from("course_topics")
              .select("id")
              .eq("unit_id", unitId)
              .eq("title", topicSeed.title)
              .maybeSingle();

          if (findTopicError) throw findTopicError;

          if (existingTopic) {
            topicId = existingTopic.id;
          } else {
            const { data, error } = await supabase
              .from("course_topics")
              .insert({
                unit_id: unitId,
                title: topicSeed.title,
                description: null,
                topic_number: topicIndex + 1,
              })
              .select("id")
              .single();

            if (error || !data) {
              throw new Error(error?.message || "Could not create topic.");
            }

            topicId = data.id;
          }

          for (
            let subtopicIndex = 0;
            subtopicIndex < topicSeed.subtopics.length;
            subtopicIndex++
          ) {
            const subtopicTitle = topicSeed.subtopics[subtopicIndex];

            const { data: existingSubtopic, error: findSubtopicError } =
              await supabase
                .from("course_subtopics")
                .select("id")
                .eq("topic_id", topicId)
                .eq("title", subtopicTitle)
                .maybeSingle();

            if (findSubtopicError) throw findSubtopicError;

            if (!existingSubtopic) {
              const { error } = await supabase
                .from("course_subtopics")
                .insert({
                  topic_id: topicId,
                  title: subtopicTitle,
                  description: null,
                  subtopic_number: subtopicIndex + 1,
                });

              if (error) throw error;
            }
          }
        }
      }
    }

    await fetchData(courseId);
    setImported(true);
    setSuccess(
      `${syllabusKey} syllabus imported successfully. Existing content was preserved.`
    );
  } catch (err) {
    setError(
      err instanceof Error
        ? `${err.message} You can safely retry the import; existing matching records will be reused.`
        : "Syllabus import failed."
    );

    await fetchData(courseId);
  } finally {
    setSaving(false);
  }
};

    const saveUnit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  if (!courseId || !title.trim()) {
    setError("Select a course and enter a unit title.");
    return;
  }

  const number = Number(unitNumber);

  if (!Number.isInteger(number) || number < 1) {
    setError("Enter a valid positive unit number.");
    return;
  }

  setSaving(true);
  setError("");
  setSuccess("");

  const values = {
    course_id: courseId,
    title: title.trim(),
    description: description.trim() || null,
    unit_number: number,
  };

  const result = editingId
    ? await supabase.from("course_units").update(values).eq("id", editingId)
    : await supabase.from("course_units").insert(values);

  if (result.error) {
    setError(result.error.message);
  } else {
    setSuccess(editingId ? "Unit updated successfully." : "Unit added successfully.");
    setEditingId(null);
    setTitle("");
    setDescription("");
    setUnitNumber(String(units.length + 1));
    await fetchData(courseId);
  }

  setSaving(false);
};
  const editUnit = (item: Unit) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description || "");
    setUnitNumber(String(item.unit_number));
    setError("");
    setSuccess("");
  };

  const deleteUnit = async (item: Unit) => {
    if (!window.confirm(`Delete "${item.title}"? Associated topics and subtopics may also be affected.`)) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("course_units")
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setSuccess("Unit deleted successfully.");
      await fetchData(courseId);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading syllabus management...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="font-semibold text-[#173B70] hover:underline">
          ← Back to Admin Dashboard
        </Link>

        <div className="mb-8 mt-6">
          <h1 className="text-3xl font-bold text-[#172033]">
            Course Syllabus Management
          </h1>
          <p className="mt-2 text-gray-600">
            Manage course-specific sections, units, topics and subtopics.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg bg-green-50 p-4 text-green-700">
            {success}
          </div>
        )}

        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <label className="mb-2 block font-semibold">Select Course</label>

          <select
            value={courseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Choose a course</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} {course.category ? `(${course.category})` : ""}
              </option>
            ))}
          </select>

          {courseId && (
            <div className="mt-5 rounded-lg border border-[#DCE5F0] bg-[#F8FAFD] p-4">
              <p className="font-semibold text-[#173B70]">
                Detected syllabus: {syllabusKey || "Not recognised"}
              </p>

              {syllabus ? (
                <>
                  <p className="mt-1 text-sm text-gray-600">
                    {syllabus.length} sections ·{" "}
                    {syllabus.reduce((total, section) => total + section.units.length, 0)} units
                  </p>

                  <button
                    type="button"
                    onClick={importSyllabus}
                    disabled={saving || imported}
                    className="mt-4 rounded-lg bg-[#F4B942] px-5 py-3 font-semibold text-[#172033] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Importing syllabus..."
                      : imported
                        ? "Syllabus Already Imported"
                        : `Import ${syllabusKey} Syllabus`}
                  </button>

        
                </>
              ) : (
                <p className="mt-2 text-sm text-gray-600">
                  Check the course title or category. Use a category such as CSIR-NET, DBT-BET, GATE or ICMR.
                </p>
              )}
            </div>
          )}
        </section>

        {courseId && (
  <>
    <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-bold text-[#173B70]">
        {editingId ? "Edit Unit" : "Add New Unit"}
      </h2>

      <form onSubmit={saveUnit} className="space-y-4">
        <div>
          <label className="mb-1 block font-medium">Unit Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter unit title"
            className="w-full rounded-lg border p-3"
            required
          />
        </div>

        <div>
          <label className="mb-1 block font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter unit description"
            className="w-full rounded-lg border p-3"
            rows={3}
          />
        </div>

        <div>
          <label className="mb-1 block font-medium">Unit Number</label>
          <input
            type="number"
            min="1"
            value={unitNumber}
            onChange={(e) => setUnitNumber(e.target.value)}
            className="w-full rounded-lg border p-3"
            required
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#173B70] px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update Unit" : "Add Unit"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setTitle("");
                setDescription("");
                setUnitNumber(String(units.length + 1));
              }}
              className="rounded-lg border px-5 py-3 font-semibold"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>

    <section className="rounded-xl bg-white p-6 shadow-sm">
  <h2 className="mb-5 text-xl font-bold text-[#173B70]">
    Course Syllabus ({sections.length} Sections · {units.length} Units)
  </h2>

  {sections.length === 0 ? (
    <p className="text-gray-500">No sections found for this course.</p>
  ) : (
    <div className="space-y-6">
      {sections.map((section) => {
        const sectionUnits = units.filter(
          (item) => item.section_id === section.id
        );

        return (
          <div key={section.id} className="rounded-xl border p-5">
            <h3 className="mb-4 text-lg font-bold text-[#173B70]">
              SECTION {section.section_number}: {section.title}
            </h3>

            <div className="space-y-3">
              {sectionUnits.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-lg bg-[#F5F8FC] p-4 md:flex-row md:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#F4B942]">
                      UNIT {String(item.unit_number).padStart(2, "0")}
                    </p>

                    <h4 className="font-bold text-[#172033]">
                      {item.title}
                    </h4>

                    {item.description && (
                      <p className="mt-1 text-sm text-gray-500">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => editUnit(item)}
                      className="rounded-lg border border-[#173B70] px-4 py-2 text-sm font-semibold text-[#173B70]"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteUnit(item)}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {sectionUnits.length === 0 && (
                <p className="text-sm text-gray-500">
                  No units in this section.
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  )}
</section>
          </>
        )}
      </div>
    </main>
  );
}
