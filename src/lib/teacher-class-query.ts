import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

export const teacherClassParams = z.object({ dept: z.enum(["islamiyya", "tahfiz", "extra"]), year: z.string().uuid() });

export function teacherClassQuery(dept: string, year: string) {
  return queryOptions({
    queryKey: ["teacher-class-roster", dept, year],
    queryFn: async () => {
      const params = teacherClassParams.parse({ dept, year });
      const { data: students, error } = await supabase.rpc("teacher_class_students", { _department: params.dept, _year: params.year });
      if (error) throw new Error(error.message);
      const { data: academicYear, error: yearError } = await supabase.from("academic_years").select("name").eq("id", year).single();
      if (yearError) throw new Error(yearError.message);
      return { name: academicYear.name, students: students ?? [] };
    },
  });
}