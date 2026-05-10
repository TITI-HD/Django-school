from django.shortcuts import render, get_object_or_404, redirect
from django.urls import reverse_lazy
from django.views.generic import CreateView, ListView, DetailView, UpdateView
from django.contrib.auth.mixins import LoginRequiredMixin, UserPassesTestMixin
from django.http import HttpResponse
from django.template.loader import render_to_string
from django.conf import settings
from .models import Dossier, Extrait, Commentaire
import os
import weasyprint

# 1. Soumission d'un nouveau dossier par le citoyen
class DossierCreateView(LoginRequiredMixin, CreateView):
    model = Dossier
    fields = ['type_acte', 'nom_concerne', 'prenom_concerne', 'date_evenement', 'lieu_evenement', 'piece_justificative', 'priorite']
    template_name = 'core/dossier_form.html'
    success_url = reverse_lazy('citoyen_dashboard')

    def form_valid(self, form):
        form.instance.demandeur = self.request.user
        # Logique pour notification Agent à ajouter ici
        return super().form_valid(form)

# 2. Tableau de bord Agent
class AgentDashboardView(LoginRequiredMixin, UserPassesTestMixin, ListView):
    model = Dossier
    template_name = 'core/agent_dashboard.html'
    context_object_name = 'dossiers'
    paginate_by = 10
    
    def test_func(self):
        return self.request.user.is_agent()

    def get_queryset(self):
        queryset = Dossier.objects.all().order_by('-priorite', '-date_soumission')
        statut = self.request.GET.get('statut')
        search_query = self.request.GET.get('q')
        
        if statut:
            queryset = queryset.filter(statut=statut)
        if search_query:
            queryset = queryset.filter(id__icontains=search_query) | queryset.filter(nom_concerne__icontains=search_query)
        
        return queryset

# 3. Vue de détail et commentaire Agent
class DossierDetailView(LoginRequiredMixin, DetailView):
    model = Dossier
    template_name = 'core/dossier_detail.html'
    context_object_name = 'dossier'

    def post(self, request, *args, **kwargs):
        dossier = self.get_object()
        
        # Gestion des commentaires
        if 'add_comment' in request.POST:
            contenu = request.POST.get('contenu')
            if contenu:
                Commentaire.objects.create(dossier=dossier, auteur=request.user, contenu=contenu)
                
        # Changement de statut par agent
        if request.user.is_agent() and 'change_statut' in request.POST:
            nouveau_statut = request.POST.get('statut')
            if nouveau_statut in dict(Dossier.STATUT_CHOICES):
                dossier.statut = nouveau_statut
                dossier.save()
                # Envoyer un email au citoyen
                # send_mail('Changement de statut', f'Votre dossier est passé en: {nouveau_statut}', ...)
                
        return redirect('dossier_detail', pk=dossier.pk)

# 4. Génération PDF avec WeasyPrint
def generate_pdf(request, pk):
    dossier = get_object_or_404(Dossier, pk=pk)
    
    if not request.user.is_agent():
        return HttpResponse('Non autorisé', status=403)
        
    html_string = render_to_string('core/pdf_template.html', {'dossier': dossier})
    html = weasyprint.HTML(string=html_string, base_url=request.build_absolute_uri())
    pdf = html.write_pdf()
    
    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="Extrait_{dossier.id}.pdf"'
    
    # Optionnel: enregistrer le PDF dans la BD
    # extrait, created = Extrait.objects.get_or_create(dossier=dossier, agent_valideur=request.user.agent_profile)
    # ... sauvegarder le raw PDF.
    
    return response

