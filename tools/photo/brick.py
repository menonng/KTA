# The brick hotel at 홍익로5길 32, from a photograph square to its front (picture enlarged to 1880 x 1254):
# no camera to solve; one scale (93.75 px/m) from the plot's width, 16.8 m between x = 205 and 1780.
S=1575/16.8
u=lambda x:round((x-205)/S,2); y=lambda q:round((1140-q)/S,2)
print('light truck in the drive', round(152/S,2), 'm wide (1.74 with its place a little behind the front)')
print('piers above', [u(x) for x in (271,565,861,1155,1445,1730)], 'below', [(u(a),u(b)) for a,b in ((205,272),(565,617),(1195,1285),(1705,1780))])
for n,q in dict(apron=880,apron_top=813,canopy=785,letters=740,letters_top=682,belt=660,sill=632,panel_top=512,spring=362,arch=245,brick_top=195,cornice=150,parapet=110).items(): print(n, y(q))
