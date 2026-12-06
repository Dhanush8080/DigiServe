# Task 24: Employee Bonus
# Take salary and years of experience. 5+ years -> 15%; 3-4 -> 10%;
# 1-2 -> 5%; less than 1 -> no bonus.

salary = float(input("Enter your salary: "))
experience = float(input("Enter years of experience: "))

if experience >= 5:
    bonus_rate = 15
elif experience >= 3:
    bonus_rate = 10
elif experience >= 1:
    bonus_rate = 5
else:
    bonus_rate = 0

bonus = (salary * bonus_rate) / 100
final_salary = salary + bonus

print("Bonus Rate:", bonus_rate, "%")
print("Bonus Amount:", bonus)
print("Final Salary:", final_salary)
