export const applicationPath=(id:string)=>`/applications/${encodeURIComponent(id)}`;
export const collaborationPath=(id:string)=>`/sponsorships?deal=${encodeURIComponent(id)}`;
export const resultsPath=(id:string)=>`/results?deal=${encodeURIComponent(id)}`;
