import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import ScrollToTop from './components/ScrollToTop';

function RedirectToStaticPreview({ target }: { target: string }) {
  useEffect(() => {
    window.location.replace(target);
  }, [target]);
  return <div className="bg-black min-h-screen" />;
}

const LandingPage = lazy(() => import('./pages/LandingPage'));
const InternationalizationPage = lazy(() => import('./pages/InternationalizationPage'));
const FranchiseLandingPage = lazy(() => import('./pages/FranchiseLandingPage'));
const FranchiseLessonsPage = lazy(() => import('./pages/FranchiseLessonsPage'));
const FranchiseCRMPage = lazy(() => import('./pages/FranchiseCRMPage'));
const EbookLandingPage = lazy(() => import('./pages/EbookLandingPage'));
const EbookLandingPageEn = lazy(() => import('./pages/EbookLandingPageEn'));
const FranqueadorLandingPage = lazy(() => import('./pages/FranqueadorLandingPage'));
const FranqueadorLandingPageEn = lazy(() => import('./pages/FranqueadorLandingPageEn'));
const EbookSuccessPage = lazy(() => import('./pages/EbookSuccessPage'));
const MemberActivatePage = lazy(() => import('./pages/MemberActivatePage'));
const MemberLoginPage = lazy(() => import('./pages/MemberLoginPage'));
const MemberForgotPasswordPage = lazy(() => import('./pages/MemberForgotPasswordPage'));
const MemberDashboardPage = lazy(() => import('./pages/MemberDashboardPage'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminAutomacoes = lazy(() => import('./pages/AdminAutomacoes'));
const LinkCommercePage = lazy(() => import('./pages/LinkCommercePage'));
const CartaoPage = lazy(() => import('./pages/CartaoPage'));
const EmpresarialPage = lazy(() => import('./pages/EmpresarialPage'));
const WorkshopPage = lazy(() => import('./pages/WorkshopPage'));

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Suspense fallback={<div className="bg-black min-h-screen" />}>
      <Routes>
        <Route path="/" element={<RedirectToStaticPreview target="/novo/index.html" />} />
        <Route path="/legado" element={<LandingPage />} />
        <Route path="/workshop" element={<WorkshopPage />} />
        <Route path="/workshop-brasil-europa" element={<WorkshopPage />} />
        <Route path="/empresarial" element={<EmpresarialPage />} />
        <Route path="/consultoria-estrategica" element={<EmpresarialPage />} />
        <Route path="/mentoria-estrategica" element={<EmpresarialPage />} />
        <Route path="/link" element={<LinkCommercePage />} />
        <Route path="/cartao" element={<CartaoPage />} />
        <Route path="/internationalization" element={<InternationalizationPage />} />
        <Route path="/franquia" element={<FranchiseLandingPage />} />
        <Route path="/franquia/aulas" element={<FranchiseLessonsPage />} />
        <Route path="/franquia/crm" element={<FranchiseCRMPage />} />

        {/* Ebook Sales Funnel */}
        <Route path="/ebook" element={<EbookLandingPage />} />
        <Route path="/ebook-ingles" element={<EbookLandingPageEn />} />
        <Route path="/franqueador" element={<FranqueadorLandingPage />} />
        <Route path="/franqueador-ingles" element={<FranqueadorLandingPageEn />} />
        <Route path="/ebook/sucesso" element={<EbookSuccessPage />} />

        {/* Member Area · Biblioteca multi-produto */}
        <Route path="/membro/ativar" element={<MemberActivatePage />} />
        <Route path="/membro/redefinir" element={<MemberActivatePage />} />
        <Route path="/membro/login" element={<MemberLoginPage />} />
        <Route path="/membro/esqueci-senha" element={<MemberForgotPasswordPage />} />
        <Route path="/membro" element={<MemberDashboardPage />} />

        {/* Preview subpages of the new Up.INTELLIG3NCE site */}
        <Route path="/novo" element={<RedirectToStaticPreview target="/novo/index.html" />} />

        {/* Admin CRM Routes */}
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/automacoes" element={<AdminAutomacoes />} />
      </Routes>
      </Suspense>
    </Router>
  );
}
