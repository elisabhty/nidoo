import numpy as np,torch,json
from transformers import AutoModel,AutoTokenizer
# les mots montrés au maître : plusieurs phrases par réponse, sur le visage (p) ou le cadre large (g)
Q={
 'cheveux':('g',{'blond':['a photo of a person with blond hair','a face with light blonde hair'],'roux':['a photo of a person with red hair','a face with ginger orange hair'],'brun':['a photo of a person with brown hair','a face with chestnut brown hair'],'noir':['a photo of a person with black hair','a face with jet black hair'],'gris':['a photo of a person with gray hair','a face with white silver hair','an old person with white hair']}),
 'couvert':('g',{'cheveux':['a photo of a person with visible hair','a photo of a face, hair visible'],'voile':['a photo of a woman wearing a hijab','a face with a headscarf covering the hair'],'chauve':['a photo of a bald man','a person with a shaved head, no hair'],'chapeau':['a photo of a person wearing a hat','a person wearing a cap']}),
 'nuance':('g',{'clair':['a person with light brown hair','a person with light coloured hair'],'fonce':['a person with dark brown hair','a person with very dark hair']}),
 'longueur':('g',{'ras':['a person with a buzz cut','a person with very short shaved hair'],'court':['a person with short hair','a person with a short haircut above the ears'],'milong':['a person with shoulder length hair','a person with a bob haircut'],'long':['a person with long hair','a person with very long hair below the shoulders']}),
 'texture':('g',{'raide':['a person with straight hair'],'ondule':['a person with wavy hair'],'boucle':['a person with curly hair'],'crepu':['a person with afro hair','a person with coily kinky hair']}),
 'coiffure':('g',{'libre':['a person with loose hair','a person with hair down'],'attache':['a person with hair in a bun','a woman with hair tied up in a bun'],'queue':['a person with a ponytail','a girl with pigtails'],'tresses':['a person with braided hair','a person with braids'],'locks':['a person with dreadlocks'],'frange':['a person with bangs','a person with a fringe covering the forehead']}),
 'barbe':('p',{'non':['a clean-shaven face','a face without beard'],'moustache':['a man with a moustache and no beard'],'courte':['a man with stubble','a man with a short beard'],'longue':['a man with a long full beard','a man with a thick bushy beard']}),
 'lunettes':('p',{'non':['a face without glasses'],'oui':['a face wearing eyeglasses','a person wearing glasses']}),
 'soleil':('p',{'non':['a face with visible eyes'],'oui':['a person wearing dark sunglasses']}),
 'yeux':('p',{'marron':['a face with brown eyes','a face with dark eyes'],'vert':['a face with green eyes'],'bleu':['a face with blue eyes'],'gris':['a face with gray eyes'],'noisette':['a face with hazel eyes']}),
 'rousseur':('p',{'non':['a face with smooth clear skin'],'oui':['a face with freckles']}),
 'forme':('p',{'rondes':['a person wearing round glasses'],'carrees':['a person wearing square rectangular glasses'],'papillon':['a woman wearing cat-eye glasses']}),
 'monture':('p',{'noire':['a person wearing black framed glasses'],'ecaille':['a person wearing brown tortoiseshell glasses'],'doree':['a person wearing thin gold metal glasses'],'rouge':['a person wearing red glasses'],'bleue':['a person wearing blue glasses'],'rose':['a person wearing pink glasses']}),
 'voile':('g',{'rose':['a woman wearing a pink hijab'],'marine':['a woman wearing a navy blue hijab'],'beige':['a woman wearing a beige hijab'],'lilas':['a woman wearing a purple hijab'],'sauge':['a woman wearing a green hijab'],'bordeaux':['a woman wearing a dark red hijab'],'noir':['a woman wearing a black hijab'],'blanc':['a woman wearing a white hijab'],'moutarde':['a woman wearing a yellow hijab'],'ciel':['a woman wearing a light blue hijab']}),
}
Q['teint']=('p',{'0':['a face with very pale porcelain skin'],'1':['a face with fair light skin'],'2':['a face with olive tan skin'],'3':['a face with brown skin'],'4':['a face with very dark black skin']})
Q['style']=('p',{'femme':['the face of a woman','the face of a girl'],'homme':['the face of a man','the face of a boy']})
if __name__=='__main__':
    torch.set_num_threads(1)
    n='google/siglip2-base-patch16-224'; t=AutoTokenizer.from_pretrained(n); m=AutoModel.from_pretrained(n).eval(); o={}
    for q,(v,r) in Q.items():
        w=[]
        for k,ph in r.items():
            x=t([p.lower() for p in ph],padding='max_length',max_length=64,truncation=True,return_tensors='pt')
            with torch.inference_mode(): e=m.get_text_features(input_ids=x['input_ids']); e=getattr(e,'pooler_output',e)
            e=(e/e.norm(dim=-1,keepdim=True)).mean(0); w.append((e/e.norm()).numpy())
        o[q]=np.stack(w)
    np.savez('/tmp/perso/mots.npz',**o); print('ok')
