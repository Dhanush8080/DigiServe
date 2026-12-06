name = input("Enter employee name: ")
experience = float(input("Enter years of experience: "))
rating = float(input("Enter performance rating (out of 10): "))
attendance = float(input("Enter attendance percentage: "))
salary = float(input("Enter salary: "))
if rating >= 9 and attendance >= 90:
    category = "Excellent"
    bonus_rate = 20
elif rating >= 7 and attendance >= 80:
    category = "Good"
    bonus_rate = 10
elif rating >= 5 and attendance >= 75:
    category = "Average"
    bonus_rate = 5
else:
    category = "Needs Improvement"
    bonus_rate = 0
bonus = (salary * bonus_rate) / 100
final_salary = salary + bonus
print("Employee Name:", name)
print("Experience:", experience)
print("Rating:", rating)
print("Attendance:", attendance)
print("Category:", category)
print("Bonus:", bonus)
print("Final Salary:", final_salary)
