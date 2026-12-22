import "./globals.css";
import "./replications.css";
import "./audit.css";
import "./scoreboard.css";
import "./journal.css";
export const metadata={title:'Tiny Labs — AI experiments',description:'Read the results of completed AI experiments, explore the recorded trials and see what each study cost.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
