"""Independent exact intersection oracle via a small barycentric feasibility LP.
No copied triangle-intersection algorithm and no repair construction.
"""
from fractions import Fraction as F
from itertools import combinations
import json,sys

def solve(matrix,rhs):
    a=[list(row)+[b]for row,b in zip(matrix,rhs)];rows=len(a);cols=len(matrix[0]);pivot=0
    for col in range(cols):
        hit=next((i for i in range(pivot,rows)if a[i][col]),None)
        if hit is None:continue
        a[pivot],a[hit]=a[hit],a[pivot];q=a[pivot][col];a[pivot]=[v/q for v in a[pivot]]
        for i in range(rows):
            if i!=pivot and a[i][col]:q=a[i][col];a[i]=[x-q*y for x,y in zip(a[i],a[pivot])]
        pivot+=1
        if pivot==rows:break
    if any(not any(row[:-1])and row[-1]for row in a):return None
    return [row for row in a if any(row[:-1])]

def bad(case):
    P=[[F(x)for x in p]for p in case['positions']];A=case['a'];B=case['b'];shared=set(A)&set(B)
    # alpha and beta are in their respective simplices; coordinates must agree.
    matrix=[[P[i][d]for i in A]+[-P[i][d]for i in B]for d in range(3)]
    matrix.extend([[F(1)]*3+[F(0)]*3,[F(0)]*3+[F(1)]*3]);rhs=[F(0)]*3+[F(1)]*2
    reduced=solve(matrix,rhs)
    if reduced is None:return False
    rank=len(reduced);vertices=[]
    for chosen in combinations(range(6),rank):
        answer=solve([[row[i]for i in chosen]for row in reduced],[row[-1]for row in reduced])
        if answer is None or len(answer)!=rank:continue
        # Every square full-rank solution has identity coefficient columns.
        values=[row[-1]for row in answer]
        if any(v<0 for v in values):continue
        full=[F(0)]*6
        for i,v in zip(chosen,values):full[i]=v
        point=[sum(full[j]*P[A[j]][d]for j in range(3))for d in range(3)]
        vertices.append(point)
    if len(shared)==3:return bool(vertices) # duplicate face is not allowed incidence
    def allowed(p):
        if any(p==P[i]for i in shared):return True
        if len(shared)==2:
            a,b=[P[i]for i in shared];v=[b[i]-a[i]for i in range(3)];u=[p[i]-a[i]for i in range(3)]
            cross=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]]
            return not any(cross)and all(min(a[i],b[i])<=p[i]<=max(a[i],b[i])for i in range(3))
        return False
    return any(not allowed(p)for p in vertices)

cases=json.load(sys.stdin)['cases'];out=[bad(c)for c in cases]
json.dump(dict(profile='fraction-barycentric-polytope-oracle-v1',cases=len(out),bad=out),sys.stdout)
