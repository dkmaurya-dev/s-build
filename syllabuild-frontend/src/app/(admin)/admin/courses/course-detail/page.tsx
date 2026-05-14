// "use client";

// import { useEffect, Suspense } from "react";
// import {
//   Skeleton,
//   CardContent,
//   Card,
//   LinearProgress,
//   Box,
// } from "@mui/material";

// import TextToSpeech from "./testToSpeech";
// import { useAppDispatch, useAppSelector } from "@/redux/hooks";
// import { courseDetails, courseDetailsById } from "@/redux/courseSlice";
// import { useSearchParams } from "next/navigation";
// import ReactMarkdown from 'react-markdown';
// import remarkMath from 'remark-math';
// import rehypeKatex from 'rehype-katex';
// import remarkGfm from 'remark-gfm';
// import remarkBreaks from 'remark-breaks';
// import rehypeHighlight from 'rehype-highlight';
// import 'katex/dist/katex.min.css';
// // ...references remain unchanged...

// type Section = {
//   slug: string;
//   title: string;
//   level: number;
//   content: string;
//   children: Section[];
// };

// interface SectionInput {
//   slug?: string;
//   title?: string;
//   level?: number;
//   content?: string;
//   children?: SectionInput[];
// }

// // Dummy ContentWithReferences component for demonstration.
// // Replace this with the actual implementation or import if available.
// // function ContentWithReferences({ text }: { text: string }) {
// //   return <div className="prose">
// //     <ReactMarkdown
// //     remarkPlugins={[remarkGfm]}
// //     >
// //       {text}
// //       </ReactMarkdown>
// //     </div>;
// // }

// function TOCList({ sections }: { sections: Section[] }) {
//   return (
//     <ul className="space-y-2">
//       {sections.map((section) => (
//         <li key={section.slug}>
//           <a href={`#${section.slug}`} className="text-blue-600 hover:underline">{section.title}</a>
//           {section.children.length > 0 && (
//             <div className="ml-4 border-l border-gray-300 pl-2 mt-2">
//               <TOCList sections={section.children} />
//             </div>
//           )}
//         </li>
//       ))}
//     </ul>
//   );
// }

// function SectionContent({ sections }: { sections: Section[] }) {
//   function isLikelyMath(inner: string) {
//     if (!inner) return false;
//     // contains explicit latex backslash or braces or math symbol or only a single token like "A" or "P(A)"
//     const hasBackslash = /\\/.test(inner);
//     const hasBraces = /[{}]/.test(inner);
//     const mathWordsOrCmds = /\b(emptyset|varnothing|in|cup|cap|times|subset|supset|cap|cup|\\begin{bmatrix}|\\end{bmatrix}|\\begin{pmatrix}|\\end{pmatrix}|\\begin{vmatrix}|\\end{vmatrix})\b/i;
//     const mathSymbols = /[∪∩×∈∉∞≈≠≤≥]/;
//     const singleToken = /^[A-Za-z0-9]+$/; // "A", "B", "P"
//     const containsStopWords = /\b(the|and|for|with|that|which|this|are|is|of|in|on|by|to|from|as|or)\b/i;

//     // If it already has dollar signs or already looks like LaTeX, treat as math
//     if (/\$/.test(inner)) return true;

//     if ((hasBackslash || hasBraces || mathSymbols.test(inner) || mathWordsOrCmds.test(inner) || singleToken.test(inner))
//         && !containsStopWords.test(inner)) {
//       return true;
//     }

//     return false;
//   }

//   function formatSetTheorySymbols(text: string): string {
//     if (!text) return text;

//     // 1) Convert display \[ ... \] -> $$ ... $$
//     text = text.replace(/\\\[(.*?)\\\]/g, (_, expr) => `$$${expr.trim()}$$`);

//     // 2) Convert inline \( ... \) -> $...$
//     text = text.replace(/\\\((.*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);

//     // 3) Convert parenthesis that look like math into $...$
//     //    We match parentheses with no nested parentheses (simple heuristic).
//     text = text.replace(/\(([^()]{1,500}?)\)/g, (match, inner) => {
//       const trimmed = inner.trim();

//       // Avoid converting common english parentheticals like (see above) etc.
//       // isLikelyMath returns true for math-like patterns.
//       if (isLikelyMath(trimmed)) {
//         return `$${trimmed}$`;
//       }
//       return match; // leave as-is
//     });

//     // 4) Fix common LaTeX issues: convert plain { } to \{ \} when appearing in inline math
//     //    (only inside $...$ blocks). This is optional and mild.
//     //    We avoid touching outside math. Replace contents inside $...$ with same (no changes needed usually).

//     return text;
//   }
//   return (
//     <>
//       {sections.map((section) => (
//         <section key={section.slug} id={section.slug} className="mb-2 scroll-mt-24">
//           {section.level === 1 && <h1 className="text-3xl font-bold mb-4">{section.title}</h1>}
//           {section.level === 2 && <h2 className="text-2xl font-semibold mb-3">{section.title}</h2>}
//           {section.level === 3 && <h3 className="text-xl font-medium mb-2">{section.title}</h3>}
//           {section.level === 4 && <h4 className="text-xl font-medium mb-2">{section.title}</h4>}
//           {section.content && 
//             <div className="prose markdown-body">
//               <ReactMarkdown
//               remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]}
//               rehypePlugins={[rehypeHighlight, rehypeKatex]}
//               >
//                 {formatSetTheorySymbols(section.content.trim())}
//               </ReactMarkdown>
//             </div>
//           }
//           {section.children.length > 0 && (
//             <SectionContent sections={section.children} />
//           )}
//         </section>
//       ))}
//     </>
//   );
// }

// function CourseDetailsContent() {
//   const searchParams = useSearchParams();
//   const courseId = searchParams.get("courseId");
//   const dispatch = useAppDispatch();
//   const coursesDetail = useAppSelector((state) => state.course.courseDetail);
//   const courseDetailByIdRaw = useAppSelector((state) => state.course.courseTOC);

//   // Helper function to convert CourseDetail to Section
//   function toSection(detail: SectionInput): Section {
//     return {
//       slug: detail.slug || "",
//       title: detail.title || "",
//       level: detail.level || 1,
//       content: detail.content || "",
//       children: Array.isArray(detail.children)
//         ? detail.children.map(toSection)
//         : [],
//     };
//   }

//   const courseDetailById: Section[] = Array.isArray(courseDetailByIdRaw)
//     ? courseDetailByIdRaw.map(toSection)
//     : courseDetailByIdRaw
//     ? [toSection(courseDetailByIdRaw as SectionInput)]
//     : [];

//   useEffect(() => {
//     dispatch(courseDetails(courseId || ""));
//     dispatch(courseDetailsById(courseId || ""));
//   }, [dispatch, courseId]);


//   if (!coursesDetail) {
//     return (
//       <Box>
//         <LinearProgress  />
//       </Box>
//       // <div className="flex items-center justify-center h-screen">
//       //   <Skeleton variant="rectangular" width={600} height={50} />
//       //   <Skeleton variant="rectangular" width={600} height={50} />
//       //   <Skeleton variant="rectangular" width={600} height={50} />
//       //   <Skeleton variant="rectangular" width={600} height={50} />
//       //   <Skeleton variant="rectangular" width={600} height={50} />
//       // </div>
//     );
//   }
//   const summaryTextDetail = coursesDetail?.course_content || "";
//   // return (
//   //   <div className="p-8 max-w-5xl mx-auto space-y-6">
//   //     <h1 className="text-3xl font-bold">AI/ML Future</h1>
//   //     <TextToSpeech text={summaryTextDetail} />
//   //     <Card className="bg-white shadow-md rounded-2xl" id="content">
//   //       <CardContent>
//   //         <ContentWithReferences text={summaryTextDetail} />
//   //       </CardContent>
//   //     </Card>
//   //   </div>
//   // );

//   return (
//     coursesDetail && coursesDetail?.markdown_content ?(
//     <div className="mx-auto max-w-7xl px-4 py-6 flex flex-col md:flex-row gap-8">
//       <aside className="md:w-1/4 w-full md:sticky md:top-14 h-auto md:h-[calc(100vh-6rem)] overflow-auto border-b md:border-b-0 md:border-r border-gray-200 pb-4 md:pb-0 md:pr-6 bg-white">
//         <h2 className="text-xl font-bold mb-4">Table of Contents</h2>
//         <TOCList sections={courseDetailById ?? []} />
//       </aside>
//       <main className="md:w-3/4 w-full prose max-w-none">
//         <TextToSpeech text={summaryTextDetail} />
//         <Card className="bg-white shadow-md rounded-2xl" id="content">
//           <CardContent className="p-6 space-y-4">
//             <SectionContent sections={courseDetailById} />
//           </CardContent>
//         </Card>

//       </main>
//     </div>
//     ):("No Content Found")
//   );
// }

// function CourseDetailsPage() {
//   return (
//     <Suspense fallback={<Skeleton variant="rectangular" width={800} height={400} />}>
//       <CourseDetailsContent />
//     </Suspense>
//   );
// }


// export default CourseDetailsPage;


"use client";

import { useEffect, Suspense, useState } from "react";
import {
  Skeleton,
  CardContent,
  Card,
  LinearProgress,
  Box,
} from "@mui/material";

import TextToSpeech from "./testToSpeech";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { courseDetails, courseDetailsById } from "@/redux/courseSlice";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeHighlight from "rehype-highlight";
import "katex/dist/katex.min.css";
// ...references remain unchanged...
import * as React from "react";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";


type Section = {
  slug: string;
  title: string;
  level: number;
  content: string;
  children: Section[];
};

interface SectionInput {
  slug?: string;
  title?: string;
  level?: number;
  content?: string;
  children?: SectionInput[];
}

// Dummy ContentWithReferences component for demonstration.
// Replace this with the actual implementation or import if available.
// function ContentWithReferences({ text }: { text: string }) {
//   return <div className="prose">
//     <ReactMarkdown
//     remarkPlugins={[remarkGfm]}
//     >
//       {text}
//       </ReactMarkdown>
//     </div>;
// }
function containsSlug(section: Section, slug: string | null): boolean {
  if (!slug) return false;
  if (section.slug === slug) return true;

  return section.children?.some(child => containsSlug(child, slug)) ?? false;
}

function TOCList({ sections, setSlug }: { sections: Section[], setSlug: (slug: string) => void }) {
  return (
    <ul className="space-y-2">
      {sections.map((section) => (
        <li key={section.slug}>
          <a
            href={`#${section.slug}`}
            className="text-blue-600 hover:underline"
            onClick={() => setSlug(section.slug)}
          >
            {section.title}
          </a>
          {section.children.length > 0 && (
            <div className="ml-4 border-l border-gray-300 pl-2 mt-2">
              <TOCList sections={section.children} setSlug={setSlug} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function SectionContent({ sections, slug }: { sections: Section[], slug: string | null }) {
  // debug: you can toggle this to false once things are working

  const buildParentMap = React.useCallback(
    (
      sections: Section[],
      parent: string | null = null,
      map: Record<string, string | null> = {}
    ) => {
      for (const sec of sections) {
        map[sec.slug] = parent;
        if (sec.children?.length) {
          buildParentMap(sec.children, sec.slug, map);
        }
      }
      return map;
    },
    []
  );
  // Track open/closed state per slug
  // const [open, setOpen] = React.useState<Record<string, boolean>>({});
  const [activeSlug, setActiveSlug] = React.useState<string | null>(null);

  // useEffect(() => {
  //   if (sections?.[0]?.children?.length) {
  //     const firstSlug = sections[0].children[0].slug;
  //     setOpen({ [firstSlug]: true }); // ✅ only first accordion expanded
  //   }
  // }, [sections]);
  useEffect(() => {
    if (slug) {
      setActiveSlug(slug);
    }
  }, [slug])

  // toggle handler stays same
  // const handleToggle =
  //   (key: string) => (_e: React.SyntheticEvent, isExpanded: boolean) => {
  //     setOpen((prev) => ({ ...prev, [key]: isExpanded }));
  //   };
  const handleToggle =
    (key: string) => (_: React.SyntheticEvent, isExpanded: boolean) => {
      if (isExpanded) {
        setActiveSlug(key);
      } else {
        // 👇 fallback to parent instead of closing everything
        setActiveSlug(parentMap[key] ?? null);
      }
    };

  const parentMap = React.useMemo(
    () => buildParentMap(sections),
    [sections, buildParentMap]
  );


  console.log(sections, "sectionsRaw");
  // Heuristic: decide if a parenthesized expression looks like math
  function isLikelyMath(inner: string) {
    if (!inner) return false;
    // contains explicit latex backslash or braces or math symbol or only a single token like "A" or "P(A)"
    const hasBackslash = /\\/.test(inner);
    const hasBraces = /[{}]/.test(inner);
    const mathWordsOrCmds = /\b(emptyset|varnothing|in|cup|cap|times|subset|supset|cap|cup|\\begin{bmatrix}|\\end{bmatrix}|\\begin{pmatrix}|\\end{pmatrix}|\\begin{vmatrix}|\\end{vmatrix})\b/i;
    const mathSymbols = /[∪∩×∈∉∞≈≠≤≥]/;
    const singleToken = /^[A-Za-z0-9]+$/; // "A", "B", "P"
    const containsStopWords = /\b(the|and|for|with|that|which|this|are|is|of|in|on|by|to|from|as|or)\b/i;

    // If it already has dollar signs or already looks like LaTeX, treat as math
    if (/\$/.test(inner)) return true;

    if ((hasBackslash || hasBraces || mathSymbols.test(inner) || mathWordsOrCmds.test(inner) || singleToken.test(inner))
      && !containsStopWords.test(inner)) {
      return true;
    }

    return false;
  }

  function formatSetTheorySymbols(text: string): string {
    if (!text) return text;

    // 1) Convert display \[ ... \] -> $$ ... $$
    text = text.replace(/\\\[(.*?)\\\]/g, (_, expr) => `$$${expr.trim()}$$`);

    // 2) Convert inline \( ... \) -> $...$
    text = text.replace(/\\\((.*?)\\\)/g, (_, expr) => `$${expr.trim()}$`);

    // 3) Convert parenthesis that look like math into $...$
    //    We match parentheses with no nested parentheses (simple heuristic).
    text = text.replace(/\(([^()]{1,500}?)\)/g, (match, inner) => {
      const trimmed = inner.trim();

      // Avoid converting common english parentheticals like (see above) etc.
      // isLikelyMath returns true for math-like patterns.
      if (isLikelyMath(trimmed)) {
        return `$${trimmed}$`;
      }
      return match; // leave as-is
    });

    // 4) Fix common LaTeX issues: convert plain { } to \{ \} when appearing in inline math
    //    (only inside $...$ blocks). This is optional and mild.
    //    We avoid touching outside math. Replace contents inside $...$ with same (no changes needed usually).

    return text;
  }








  return (
    <div className="mb-2 scroll-mt-24">
      {sections?.map((parent) => {
        return (
          <React.Fragment key={parent.slug}>
            <p className="font-bold my-2 text-xl">{parent.title}</p>

            {parent.level === 1 &&
              !!parent.children?.length &&
              parent.children.map((section) => {
                // const isOpen = !!open[section.slug];
                // const isOpen = activeSlug === section.slug;

                return (
                  <section
                    key={section.slug}
                    id={section.slug}
                    className="mb-2 scroll-mt-2"
                  >
                    <Accordion
                      expanded={containsSlug(section, activeSlug)} onChange={handleToggle(section.slug)}
                      slotProps={{ transition: { timeout: 400 } }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMoreIcon />}
                        aria-controls={`${section.slug}-content`}
                        id={`${section.slug}`}
                        sx={{
                          minHeight: 36,
                          '&.Mui-expanded': {
                            minHeight: 36,
                          },
                          '& .MuiAccordionSummary-content': {
                            margin: 0,
                          },
                          '& .MuiAccordionSummary-content.Mui-expanded': {
                            margin: 0,
                          },
                          padding: '0 8px',
                        }}
                      >
                        <Typography component="span">
                          {section.level === 1 && (
                            <h1 className="font-bold">{section.title}</h1>
                          )}
                          {section.level === 2 && (
                            <h2 className="font-semibold">{section.title}</h2>
                          )}
                          {section.level === 3 && (
                            <h3 className="font-medium">{section.title}</h3>
                          )}
                          {section.level === 4 && (
                            <h4 className="font-bold">{section.title}</h4>
                          )}
                        </Typography>
                      </AccordionSummary>

                      <AccordionDetails>
                        <div className="prose markdown-body prose-p:mt-0 prose-p:mb-2">
                          <ReactMarkdown
                            remarkPlugins={[
                              remarkGfm,
                              remarkBreaks,
                              remarkMath,
                            ]}
                            rehypePlugins={[rehypeHighlight, rehypeKatex]}
                          >
                            {formatSetTheorySymbols(section.content.trim())}
                          </ReactMarkdown>
                        </div>

                        {/* Nested accordions (level 2 -> children) */}
                        {section.level === 2 &&
                          !!section.children?.length &&
                          section.children.map((item) => {
                            // const isChildOpen = slug?.includes(item.slug) || !!open[item.slug];

                            return (
                              <Accordion
                                key={item.slug}
                                expanded={containsSlug(item, activeSlug)}
                                onChange={handleToggle(item.slug)}
                                slotProps={{ transition: { timeout: 400 } }}
                              >
                                <AccordionSummary
                                  expandIcon={<ExpandMoreIcon />}
                                  aria-controls={`${item.slug}-content`}
                                  id={`${item.slug}`}
                                  sx={{
                                    minHeight: 36,
                                    '&.Mui-expanded': {
                                      minHeight: 36,
                                    },
                                    '& .MuiAccordionSummary-content': {
                                      margin: 0,
                                    },
                                    '& .MuiAccordionSummary-content.Mui-expanded': {
                                      margin: 0,
                                    },
                                    padding: '0 8px',
                                  }}
                                >
                                  <Typography component="span">
                                    {item.level === 3 && (
                                      <h3 className="font-semibold">
                                        {item.title}
                                      </h3>
                                    )}
                                  </Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                  <div className="prose markdown-body prose-p:mt-0 prose-p:mb-2">
                                    <ReactMarkdown
                                      remarkPlugins={[
                                        remarkGfm,
                                        remarkBreaks,
                                        remarkMath,
                                      ]}
                                      rehypePlugins={[
                                        rehypeHighlight,
                                        rehypeKatex,
                                      ]}
                                    >
                                      {formatSetTheorySymbols(
                                        item.content.trim()
                                      )}
                                    </ReactMarkdown>
                                  </div>

                                  {item.level === 3 &&
                                    !!item.children?.length &&
                                    item.children.map((item2) => {
                                      // const isChildOpen = slug?.includes(item2.slug)||!!open[item2.slug];

                                      return (
                                        <Accordion
                                          key={item2.slug}
                                          expanded={containsSlug(item2, activeSlug)} onChange={handleToggle(item2.slug)}
                                          slotProps={{
                                            transition: { timeout: 400 },
                                          }}
                                        >
                                          <AccordionSummary
                                            expandIcon={<ExpandMoreIcon />}
                                            aria-controls={`${item2.slug}-content`}
                                            id={`${item2.slug}`}
                                            sx={{
                                              minHeight: 36,
                                              '&.Mui-expanded': {
                                                minHeight: 36,
                                              },
                                              '& .MuiAccordionSummary-content': {
                                                margin: 0,
                                              },
                                              '& .MuiAccordionSummary-content.Mui-expanded': {
                                                margin: 0,
                                              },
                                              padding: '0 8px',
                                            }}
                                          >
                                            <Typography component="span">
                                              {item2.level === 4 && (
                                                <h3 className="!font-semibold">
                                                  {item2.title}
                                                </h3>
                                              )}
                                            </Typography>
                                          </AccordionSummary>
                                          <AccordionDetails>
                                            <div className="prose markdown-body prose-p:mt-0 prose-p:mb-2">
                                              <ReactMarkdown
                                                remarkPlugins={[
                                                  remarkGfm,
                                                  remarkBreaks,
                                                  remarkMath,
                                                ]}
                                                rehypePlugins={[
                                                  rehypeHighlight,
                                                  rehypeKatex,
                                                ]}
                                              >
                                                {formatSetTheorySymbols(
                                                  item2.content.trim()
                                                )}
                                              </ReactMarkdown>
                                            </div>
                                          </AccordionDetails>
                                        </Accordion>
                                      );
                                    })}
                                </AccordionDetails>
                              </Accordion>
                            );
                          })}
                      </AccordionDetails>
                    </Accordion>
                  </section>
                );
              })}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CourseDetailsContent() {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");
  const dispatch = useAppDispatch();
  const coursesDetail = useAppSelector((state) => state.course.courseDetail);
  const courseDetailByIdRaw = useAppSelector((state) => state.course.courseTOC);
  const [slug, setSlug] = useState<string | null>(null);
  // Helper function to convert CourseDetail to Section
  function toSection(detail: SectionInput): Section {
    return {
      slug: detail.slug || "",
      title: detail.title || "",
      level: detail.level || 1,
      content: detail.content || "",
      children: Array.isArray(detail.children)
        ? detail.children.map(toSection)
        : [],
    };
  }

  const courseDetailById: Section[] = Array.isArray(courseDetailByIdRaw)
    ? courseDetailByIdRaw.map(toSection)
    : courseDetailByIdRaw
      ? [toSection(courseDetailByIdRaw as SectionInput)]
      : [];

  useEffect(() => {
    dispatch(courseDetails(courseId || ""));
    dispatch(courseDetailsById(courseId || ""));
  }, [dispatch, courseId]);

  if (!coursesDetail) {
    return (
      <Box>
        <LinearProgress />
      </Box>
      // <div className="flex items-center justify-center h-screen">
      //   <Skeleton variant="rectangular" width={600} height={50} />
      //   <Skeleton variant="rectangular" width={600} height={50} />
      //   <Skeleton variant="rectangular" width={600} height={50} />
      //   <Skeleton variant="rectangular" width={600} height={50} />
      //   <Skeleton variant="rectangular" width={600} height={50} />
      // </div>
    );
  }
  const summaryTextDetail = coursesDetail?.course_content || "";
  // return (
  //   <div className="p-8 max-w-5xl mx-auto space-y-6">
  //     <h1 className="text-3xl font-bold">AI/ML Future</h1>
  //     <TextToSpeech text={summaryTextDetail} />
  //     <Card className="bg-white shadow-md rounded-2xl" id="content">
  //       <CardContent>
  //         <ContentWithReferences text={summaryTextDetail} />
  //       </CardContent>
  //     </Card>
  //   </div>
  // );

  return coursesDetail && coursesDetail?.markdown_content ? (
    <div className="mx-auto max-w-7xl  py-6 flex flex-col md:flex-row gap-8 ">
      <aside className="md:w-1/4 w-full md:sticky md:top-14 h-auto md:h-[calc(100vh-6rem)] overflow-auto border-b md:border-b-0 md:border-r border-gray-200 pb-4 md:pb-0 md:pr-6 bg-white">
        <h2 className="text-xl font-bold mb-4">Table of Contents</h2>
        <TOCList sections={courseDetailById ?? []} setSlug={setSlug} />
      </aside>
      <main className="md:w-3/4 w-full prose max-w-none">
        <TextToSpeech text={summaryTextDetail} />
        <Card className="bg-white shadow-md rounded-2xl" id="content">
          <CardContent className="p-6 space-y-4">
            <SectionContent sections={courseDetailById} slug={slug} />
          </CardContent>
        </Card>
      </main>
    </div>
  ) : (
    "No Content Found"
  );
}

function CourseDetailsPage() {
  return (
    <Suspense
      fallback={<Skeleton variant="rectangular" width={800} height={400} />}
    >
      <CourseDetailsContent />
    </Suspense>
  );
}

export default CourseDetailsPage;
