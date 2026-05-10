from django.db import models
from django.contrib.auth.models import AbstractUser

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('citoyen', 'Citoyen'),
        ('agent', 'Agent d\\'état civil'),
    )
    role = models.CharField(max_length=15, choices=ROLE_CHOICES, default='citoyen')
    
    def is_citoyen(self):
        return self.role == 'citoyen'
    
    def is_agent(self):
        return self.role == 'agent'

class Agent(models.Model):
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='agent_profile')
    centre_etat_civil = models.CharField(max_length=255)
    matricule = models.CharField(max_length=50, unique=True)
    
    def __str__(self):
        return f"{self.user.get_full_name()} - {self.matricule}"
