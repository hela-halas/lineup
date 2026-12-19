export function features(a: any) {
    const text = a.why_attend + " " + a.built, n = text.length - 1;
    return {
        is_student: /^yes$/i.test(a.is_student_raw) || /student/i.test(a.title),
        is_engineer: /engineer|developer|cto\b|hacker|scientist/i.test(a.title),
        is_senior: /head|vp|director|founder|ceo|coo|cto\b|lead/i.test(a.title),
        mid_size_company: ["11-50", "51-200", "201-1000"].includes(a.company_size),
        has_shipped: !!a.built && !/^(n\/a|-|\.)$/i.test(a.built),
        offers_demo: /^(yes|happy)/i.test(a.demo), open_to_roles: /^(yes|maybe)|contract/i.test(a.open_to_roles_raw),
        mentions_pain: /by hand|manually|mess|takes me|evaluating|scale|fix|churned/i.test(a.why_attend),
        uses_product: /your API|your product|your data|already use|we use/i.test(text),
        is_community_or_media: /community|newsletter|podcast|creator|advocate/i.test(a.title + " " + a.company),
        has_x_handle: !!a.x_url, mentions_audience_size: /\d\s*(k\b|subscribers|followers|members)/i.test(text),
        answer_quality: a.junk || n < 10 ? 0 : Math.min(1, n / 200)
    };
}
