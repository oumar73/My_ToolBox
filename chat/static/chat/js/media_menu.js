const btn_plus=document.querySelector(".btn_plus");
const menu_media=document.querySelector(".menu_media");
btn_plus.addEventListener("click",(e)=>{
    e.stopPropagation();
    menu_media.style.display="block";
    // menu_media.style.top=e.pageY + "px";
    // menu_media.style.left=e.pageX + "px";
    // Étape 1 : Où est le bouton sur la page ?
    const btnRect = btn_plus.getBoundingClientRect();
    // btnRect.top = la distance entre le haut de l'écran et le haut du bouton

    // Étape 2 : Où est le menu sur la page ? (sa hauteur)
    const menuRect = menu_media.getBoundingClientRect();
    // menuRect.height = la hauteur du menu

    // Étape 3 : Mettre le menu AU-DESSUS du bouton
    // Position du haut du bouton - hauteur du menu
    const topPosition = btnRect.top - menuRect.height;

    // Étape 4 : Appliquer cette position
    menu_media.style.top = topPosition-10 + "px";
    menu_media.style.left=btnRect.left +"px";
})
window.addEventListener("click",()=>{
    menu_media.style.display="none";
})
window.addEventListener("resize",()=>{
    if (menu_media.style.display=="block"){
        const btnRect = btn_plus.getBoundingClientRect();
    // btnRect.top = la distance entre le haut de l'écran et le haut du bouton

    // Étape 2 : Où est le menu sur la page ? (sa hauteur)
    const menuRect = menu_media.getBoundingClientRect();
    // menuRect.height = la hauteur du menu

    // Étape 3 : Mettre le menu AU-DESSUS du bouton
    // Position du haut du bouton - hauteur du menu
    const topPosition = btnRect.top - menuRect.height;

    // Étape 4 : Appliquer cette position
    menu_media.style.top = topPosition-10 + "px";
    menu_media.style.left=btnRect.left +"px";
    // menu_media.style.bottom="10px";
    }
})
// input:file pour declencher l'action permettant de choisir une image
const image_input=document.getElementById("image_input");
// le bouton qui perment de choisir une ou pluisieus images
const btn_choisir_image=document.querySelector(".btn_choisir_image");
// le programme qui permet de choisir les images
btn_choisir_image.addEventListener("click",()=>{
    image_input.click();
})