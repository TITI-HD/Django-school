from django.db import models
from apps.accounts.models import CustomUser, Agent

class Dossier(models.Model):
    TYPE_ACTE_CHOICES = (
        ('naissance', 'Acte de naissance'),
        ('mariage', 'Acte de mariage'),
        ('deces', 'Acte de décès'),
    )
    STATUT_CHOICES = (
        ('en_attente', 'En attente'),
        ('en_cours', 'En cours'),
        ('valide', 'Validé'),
        ('rejete', 'Rejeté'),
    )

    demandeur = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='dossiers')
    type_acte = models.CharField(max_length=20, choices=TYPE_ACTE_CHOICES)
    date_soumission = models.DateTimeField(auto_now_add=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='en_attente')
    piece_justificative = models.FileField(upload_to='pieces_justificatives/')
    priorite = models.BooleanField(default=False, help_text="Marquer comme dossier urgent")
    
    # Précisions sur la personne concernée par l'acte
    nom_concerne = models.CharField(max_length=100)
    prenom_concerne = models.CharField(max_length=100)
    date_evenement = models.DateField()
    lieu_evenement = models.CharField(max_length=255)

    def __str__(self):
        return f"Dossier #{self.id} - {self.get_type_acte_display()} - {self.nom_concerne}"

class Document(models.Model):
    """
    Gestion avancée des pièces jointes si un dossier a plusieurs fichiers.
    """
    dossier = models.ForeignKey(Dossier, on_delete=models.CASCADE, related_name='documents')
    un_fichier = models.FileField(upload_to='dossiers_documents/')
    date_ajout = models.DateTimeField(auto_now_add=True)

class Extrait(models.Model):
    dossier = models.OneToOneField(Dossier, on_delete=models.CASCADE, related_name='extrait')
    agent_valideur = models.ForeignKey(Agent, on_delete=models.SET_NULL, null=True)
    fichier_pdf = models.FileField(upload_to='extraits_generes/', null=True, blank=True)
    date_generation = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Extrait du dossier #{self.dossier.id}"

class Commentaire(models.Model):
    dossier = models.ForeignKey(Dossier, on_delete=models.CASCADE, related_name='commentaires')
    auteur = models.ForeignKey(CustomUser, on_delete=models.CASCADE)
    contenu = models.TextField()
    date_creation = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Commentaire de {self.auteur.username} sur le dossier #{self.dossier.id}"
